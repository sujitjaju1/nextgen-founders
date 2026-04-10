"""
Brain tumor MRI classification + Grad-CAM localization.
Uses DenseNet-style last conv layer for heatmap; fallback if layer name differs.
"""

import io
import logging
import tempfile
import os
import numpy as np
import cv2
import tensorflow as tf
from tensorflow.keras.preprocessing import image

logger = logging.getLogger(__name__)

CLASSES = ["glioma", "meningioma", "notumor", "pituitary"]
TARGET_SIZE = (224, 224)


def _get_last_conv_layer(model):
    """Find last conv layer for Grad-CAM (DenseNet: conv5_block16_concat)."""
    for name in ["conv5_block16_concat", "conv5_block16_2_concat", "conv4_block24_concat"]:
        try:
            return model.get_layer(name)
        except Exception:
            continue
    for layer in reversed(model.layers):
        if "conv" in layer.name.lower() and "concat" in layer.name.lower():
            return layer
    for layer in reversed(model.layers):
        if "conv" in layer.name.lower():
            return layer
    raise ValueError("No suitable conv layer found for Grad-CAM")


def predict_and_localize(model, img_path: str):
    """
    Run prediction and Grad-CAM on an image file.
    Returns (result_bgr_image, label, confidence, all_scores_dict).
    """
    img = image.load_img(img_path, target_size=TARGET_SIZE)
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0) / 255.0

    pred = model.predict(img_array, verbose=0)
    pred_class = int(np.argmax(pred[0]))
    label = CLASSES[pred_class] if pred_class < len(CLASSES) else f"Class_{pred_class}"
    confidence = float(np.max(pred[0]))
    all_scores = {
        (CLASSES[i] if i < len(CLASSES) else f"Class_{i}"): round(float(p), 4)
        for i, p in enumerate(pred[0])
    }

    orig = cv2.imread(img_path)
    if orig is None:
        orig = cv2.cvtColor((img_array[0] * 255).astype(np.uint8), cv2.COLOR_RGB2BGR)

    # Grad-CAM localization is best-effort. If a model doesn't have a suitable conv layer
    # (or gradients can't be computed), return prediction without localization instead of 500.
    try:
        last_conv = _get_last_conv_layer(model)
        grad_model = tf.keras.models.Model(
            model.inputs,
            [last_conv.output, model.output],
        )

        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(img_array)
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
        _, thresh = cv2.threshold(heatmap_uint8, 150, 255, cv2.THRESH_BINARY)
        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for cnt in contours:
            x, y, w, h = cv2.boundingRect(cnt)
            cv2.rectangle(orig, (x, y), (x + w, y + h), (0, 0, 255), 3)
    except Exception as e:
        logger.warning("Grad-CAM localization skipped: %s", e)

    return orig, label, confidence, all_scores


def predict_and_localize_from_bytes(model, file_bytes: bytes):
    """
    Run prediction + Grad-CAM from in-memory image bytes.
    Returns (result_bgr_image, label, confidence, all_scores_dict).
    """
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
