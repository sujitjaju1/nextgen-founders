"""
TB chest X-ray classification + Grad-CAM visualization (same pattern as brain tumor).
DenseNet121-style models: resolve last conv block inside nested Sequential/Functional wrappers.
"""

import logging
import os
import tempfile

import cv2
import numpy as np
import tensorflow as tf
from tensorflow.keras.preprocessing import image

logger = logging.getLogger(__name__)

CLASSES = ["Normal", "Tuberculosis"]
# This TB DenseNet model was trained on 256x256 inputs (see Streamlit reference code).
TARGET_SIZE = (256, 256)
TB_SIGMOID_THRESHOLD = 0.4

_DENSENET_LAST_CONV_NAMES = (
    "conv5_block16_concat",
    "conv5_block16_2_concat",
    "conv4_block24_concat",
)


def _find_last_conv_layer(model):
    """Return a conv feature map layer suitable for Grad-CAM (DenseNet-style)."""
    for name in _DENSENET_LAST_CONV_NAMES:
        try:
            return model.get_layer(name)
        except Exception:
            continue

    stack = list(getattr(model, "layers", []) or [])
    seen = set()
    while stack:
        layer = stack.pop()
        if id(layer) in seen:
            continue
        seen.add(id(layer))
        if isinstance(layer, tf.keras.Model):
            for name in _DENSENET_LAST_CONV_NAMES:
                try:
                    return layer.get_layer(name)
                except Exception:
                    continue
            stack.extend(getattr(layer, "layers", []) or [])

    for layer in reversed(model.layers):
        nm = layer.name.lower()
        if "conv" in nm and "concat" in nm:
            return layer
    for layer in reversed(model.layers):
        if "conv" in layer.name.lower():
            return layer
    raise ValueError("No suitable conv layer found for Grad-CAM")


def predict_and_localize(model, img_path: str):
    """
    Run prediction and Grad-CAM on an image file.
    Returns (result_bgr_image, label, confidence, all_scores_dict, bbox | None).
    """
    img = image.load_img(img_path, target_size=TARGET_SIZE)
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0) / 255.0

    pred = model.predict(img_array, verbose=0)

    # Support both:
    # - softmax 2-class: shape (1, 2)
    # - sigmoid binary: shape (1, 1) or (1,)
    pred_arr = np.array(pred).reshape(-1)
    if pred_arr.size == 1:
        tb_prob = float(pred_arr[0])
        if tb_prob > TB_SIGMOID_THRESHOLD:
            label = "Tuberculosis"
            confidence = tb_prob
        else:
            label = "Normal"
            confidence = float(1.0 - tb_prob)
        all_scores = {"Normal": round(float(1.0 - tb_prob), 4), "Tuberculosis": round(tb_prob, 4)}
        pred_class = 1 if label == "Tuberculosis" else 0
    else:
        probs = pred_arr.astype(np.float32)
        probs = probs / (float(np.sum(probs)) + 1e-8)
        pred_class = int(np.argmax(probs))
        label = CLASSES[pred_class] if pred_class < len(CLASSES) else f"Class_{pred_class}"
        confidence = float(np.max(probs))
        all_scores = {
            (CLASSES[i] if i < len(CLASSES) else f"Class_{i}"): round(float(p), 4)
            for i, p in enumerate(probs[: len(CLASSES)])
        }

    orig = cv2.imread(img_path)
    if orig is None:
        orig = cv2.cvtColor((img_array[0] * 255).astype(np.uint8), cv2.COLOR_RGB2BGR)

    bbox = None
    try:
        last_conv = _find_last_conv_layer(model)
        grad_model = tf.keras.models.Model(
            model.inputs,
            [last_conv.output, model.output],
        )

        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(img_array)
            # Grad-CAM target:
            # - sigmoid binary head: predictions shape (1, 1) → use index 0
            # - softmax head: predictions shape (1, C) → use predicted class index
            if predictions.shape.rank == 2 and int(predictions.shape[-1]) == 1:
                loss = predictions[:, 0]
            else:
                loss = predictions[:, pred_class]

        grads = tape.gradient(loss, conv_outputs)
        if grads is None:
            raise ValueError("No gradients available for Grad-CAM")

        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
        conv_outputs = conv_outputs[0]
        heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap).numpy()
        heatmap = np.maximum(heatmap, 0) / (np.max(heatmap) + 1e-8)

        heatmap_resized = cv2.resize(heatmap, (orig.shape[1], orig.shape[0]))
        heatmap_uint8 = np.uint8(255 * heatmap_resized)

        # Lung restriction (heuristic, matches your Streamlit approach)
        h, w = orig.shape[:2]
        x_min, x_max = int(0.15 * w), int(0.85 * w)
        y_min, y_max = int(0.20 * h), int(0.90 * h)

        mask = np.zeros_like(heatmap_uint8)
        mask[y_min:y_max, x_min:x_max] = heatmap_uint8[y_min:y_max, x_min:x_max]

        _, thresh = cv2.threshold(mask, 180, 255, cv2.THRESH_BINARY)
        kernel = np.ones((5, 5), np.uint8)
        thresh = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)

        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if contours:
            cnt = max(contours, key=cv2.contourArea)
            if cv2.contourArea(cnt) > 500:
                x, y, bw, bh = cv2.boundingRect(cnt)
                bbox = (int(x), int(y), int(bw), int(bh))
                cv2.rectangle(orig, (x, y), (x + bw, y + bh), (0, 0, 255), 3)
    except Exception as e:
        logger.warning("TB Grad-CAM skipped: %s", e)

    return orig, label, confidence, all_scores, bbox


def predict_and_localize_from_bytes(model, file_bytes: bytes):
    """Run prediction + Grad-CAM from in-memory image bytes."""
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
