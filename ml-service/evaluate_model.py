"""
Reproducible evaluation script for EyeDoc's preserved MobileNetV3Large OCT model.

Usage (ONLY with a genuinely independent, labeled held-out OCT test folder):
    python evaluate_model.py --test-dir "C:\\path\\to\\OCT2017\\test" --out-dir "..\\docs\\ml-evaluation"

Expected folder structure inside --test-dir:
    test/
      CNV/
      DME/
      DRUSEN/
      NORMAL/

This script NEVER fabricates metrics and does NOT modify or retrain the model.
"""

import argparse
import json
import time
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import tensorflow as tf
from PIL import Image
from sklearn.metrics import classification_report, confusion_matrix
from tensorflow.keras.applications.mobilenet_v3 import preprocess_input
from tensorflow.keras.preprocessing.image import img_to_array

CLASS_NAMES = ["CNV", "DME", "DRUSEN", "NORMAL"]
INPUT_SIZE = (160, 160)
ALLOWED_EXT = {".jpg", ".jpeg", ".png", ".webp"}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default="model/trained_eye_disease_model.h5")
    parser.add_argument("--test-dir", required=True, help="Independent labeled test dataset root")
    parser.add_argument("--out-dir", default="../docs/ml-evaluation")
    args = parser.parse_args()

    test_dir = Path(args.test_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    if not test_dir.exists():
        raise FileNotFoundError(f"Test dataset folder not found: {test_dir}")

    model = tf.keras.models.load_model(args.model, compile=False)

    y_true, y_pred, sample_rows = [], [], []
    latencies_ms = []

    for class_idx, cls in enumerate(CLASS_NAMES):
        cls_dir = test_dir / cls
        if not cls_dir.exists():
            raise FileNotFoundError(f"Missing class subfolder: {cls_dir}")
        images = sorted(p for p in cls_dir.iterdir() if p.suffix.lower() in ALLOWED_EXT)
        print(f"Evaluating {len(images)} images for class {cls}...")
        for img_path in images:
            img = Image.open(img_path).convert("RGB").resize(INPUT_SIZE)
            arr = preprocess_input(np.expand_dims(img_to_array(img), axis=0))
            t0 = time.perf_counter()
            probs = model.predict(arr, verbose=0)[0]
            latencies_ms.append((time.perf_counter() - t0) * 1000.0)
            pred_idx = int(np.argmax(probs))
            y_true.append(class_idx)
            y_pred.append(pred_idx)
            if len(sample_rows) < 20:
                sample_rows.append(
                    {
                        "file": img_path.name,
                        "true_class": cls,
                        "predicted_class": CLASS_NAMES[pred_idx],
                        "confidence": round(float(np.max(probs)), 4),
                    }
                )

    report = classification_report(
        y_true, y_pred, target_names=CLASS_NAMES, output_dict=True, zero_division=0
    )
    cm = confusion_matrix(y_true, y_pred)

    summary = {
        "model_path": args.model,
        "test_dir": str(test_dir),
        "total_images": len(y_true),
        "accuracy": round(float(report["accuracy"]), 6),
        "macro_precision": round(float(report["macro avg"]["precision"]), 6),
        "macro_recall": round(float(report["macro avg"]["recall"]), 6),
        "macro_f1": round(float(report["macro avg"]["f1-score"]), 6),
        "weighted_f1": round(float(report["weighted avg"]["f1-score"]), 6),
        "mean_inference_ms": round(float(np.mean(latencies_ms)), 2),
        "classification_report": report,
        "confusion_matrix": cm.tolist(),
        "sample_predictions": sample_rows,
    }
    (out_dir / "evaluation_metrics.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")

    # Save Confusion Matrix PNG
    fig, ax = plt.subplots(figsize=(6, 5))
    im = ax.imshow(cm, cmap="Blues")
    ax.set_xticks(range(len(CLASS_NAMES)))
    ax.set_yticks(range(len(CLASS_NAMES)))
    ax.set_xticklabels(CLASS_NAMES)
    ax.set_yticklabels(CLASS_NAMES)
    ax.set_xlabel("Predicted Class")
    ax.set_ylabel("True Class")
    ax.set_title("EyeDoc MobileNetV3Large Confusion Matrix")
    for i in range(len(CLASS_NAMES)):
        for j in range(len(CLASS_NAMES)):
            ax.text(j, i, str(cm[i, j]), ha="center", va="center", color="black")
    fig.colorbar(im, ax=ax)
    fig.tight_layout()
    fig.savefig(out_dir / "confusion_matrix.png", dpi=150)
    plt.close(fig)

    print(f"Saved evaluation results to {out_dir}")
    print(f"Accuracy: {summary['accuracy']:.4f} | Macro F1: {summary['macro_f1']:.4f}")


if __name__ == "__main__":
    main()
