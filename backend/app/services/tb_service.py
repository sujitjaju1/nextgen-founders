import logging
import os
import tempfile

import cv2
import numpy as np
import tensorflow as tf
from tensorflow.keras.preprocessing import image
from app.config import settings

logger = logging.getLogger(__name__)

CLASSES = ["Normal", "Tuberculosis"]
TARGET_SIZE = (224, 224)


def _tb_labels():
    positive = settings.TB_POSITIVE_LABEL.strip() or "Tuberculosis"
    negative = "Normal" if positive.lower() != "normal" else "Tuberculosis"
    return negative, positive


def _find_tb_backbone(full_model):
    for layer in full_model.layers:
        if isinstance(layer, tf.keras.Model) and "densenet" in layer.name.lower():
            return layer
    for layer in reversed(full_model.layers):
        if isinstance(layer, tf.keras.Model):
            return layer
    raise ValueError("Could not find a nested TB backbone model.")


def _find_last_conv_name(model):
    preferred_names = (
        "relu",
        "conv5_block16_concat",
        "conv5_block16_2_conv",
        "conv5_block15_concat",
        "conv4_block24_concat",
    )
    for name in preferred_names:
        try:
            layer = model.get_layer(name)
            rank = getattr(getattr(layer, "output", None), "shape", None)
            if rank is not None and len(layer.output.shape) == 4:
                return name
        except Exception:
            continue

    for layer in reversed(model.layers):
        try:
            output = getattr(layer, "output", None)
            if output is not None and len(output.shape) == 4:
                return layer.name
        except Exception:
            continue
    raise ValueError("Could not find a 4D convolutional layer for TB Grad-CAM.")


def _get_gradcam_tensors(img_array, full_model):
    logger.info("Initializing TB Grad-CAM pipeline")

    backbone = _find_tb_backbone(full_model)
    last_conv_name = _find_last_conv_name(backbone)
    logger.info("Using TB backbone %s with Grad-CAM layer %s", backbone.name, last_conv_name)

    backbone_grad_model = tf.keras.models.Model(
        backbone.inputs,
        [backbone.get_layer(last_conv_name).output, backbone.output],
    )

    with tf.GradientTape() as tape:
        x = tf.cast(img_array, tf.float32)
        for layer in full_model.layers:
            if layer == backbone:
                break
            x = layer(x, training=False)

        conv_outputs, backbone_output = backbone_grad_model(x, training=False)

        y = backbone_output
        passed_backbone = False
        for layer in full_model.layers:
            if layer == backbone:
                passed_backbone = True
                continue
            if passed_backbone:
                y = layer(y, training=False)

        predictions = y
        if predictions.shape[-1] == 1:
            loss = predictions[:, 0]
        else:
            pred_index = tf.argmax(predictions[0])
            loss = predictions[:, pred_index]

    grads = tape.gradient(loss, conv_outputs)
    if grads is None:
        raise ValueError("Grad-CAM gradients are unavailable for the TB model.")
    return conv_outputs[0], grads


def predict_and_localize(model, img_path: str):
    img = image.load_img(img_path, target_size=TARGET_SIZE)
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0).astype(np.float32)

    pred = model.predict(img_array, verbose=0)
    pred = np.array(pred)

    logger.info("TB prediction tensor shape: %s", pred.shape)
    raw_tb_probability = None

    if pred.shape[-1] == 1:
        tb_prob = float(pred[0][0])
        raw_tb_probability = tb_prob
        negative_label, positive_label = _tb_labels()
        label = positive_label if tb_prob > settings.TB_SIGMOID_THRESHOLD else negative_label

        confidence = tb_prob if label == positive_label else (1 - tb_prob)

        all_scores = {
            negative_label: round(1 - tb_prob, 4),
            positive_label: round(tb_prob, 4),
        }

        pred_class = 1 if label == positive_label else 0

    else:
        probs = pred[0]
        probs = probs / (np.sum(probs) + 1e-8)

        pred_class = int(np.argmax(probs))
        label = CLASSES[pred_class]
        confidence = float(probs[pred_class])

        all_scores = {
            CLASSES[i]: round(float(probs[i]), 4)
            for i in range(len(CLASSES))
        }

    orig = cv2.imread(img_path)
    if orig is None:
        orig = cv2.cvtColor((img_array[0] * 255).astype(np.uint8), cv2.COLOR_RGB2BGR)

    bbox = None

    try:
        conv_outputs, pooled_grads_tensor = _get_gradcam_tensors(img_array, model)
        pooled_grads = tf.reduce_mean(pooled_grads_tensor, axis=(0, 1, 2))
        heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap).numpy()

        heatmap = np.maximum(heatmap, 0)
        max_heat = np.max(heatmap)
        if max_heat == 0:
            max_heat = 1e-8
        heatmap /= max_heat

        heatmap = cv2.resize(heatmap, (orig.shape[1], orig.shape[0]))
        heatmap_uint8 = np.uint8(255 * heatmap)
        heatmap_colored = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
        overlay = cv2.addWeighted(orig, 0.6, heatmap_colored, 0.4, 0)
        thresh = cv2.threshold(heatmap_uint8, 180, 255, cv2.THRESH_BINARY)[1]
        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        if contours:
            cnt = max(contours, key=cv2.contourArea)
            if cv2.contourArea(cnt) > 500:
                x, y, w, h = cv2.boundingRect(cnt)
                bbox = (x, y, w, h)
                cv2.rectangle(overlay, (x, y), (x + w, y + h), (0, 0, 255), 2)

        return overlay, label, confidence, all_scores, bbox, raw_tb_probability

    except Exception as e:
        logger.error("TB Grad-CAM error: %s", e)
        return orig, label, confidence, all_scores, None, raw_tb_probability


def predict_and_localize_from_bytes(model, file_bytes: bytes):
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as f:
        f.write(file_bytes)
        path = f.name

    try:
        return predict_and_localize(model, path)
    finally:
        try:
            os.unlink(path)
        except Exception:
            pass
