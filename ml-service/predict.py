"""Usage:  py predict.py chilli leaf.jpg
         py predict.py nutrient leaf.jpg
"""
import json
import sys
from pathlib import Path

import torch
import torch.nn as nn
import torchvision.transforms as T
from PIL import Image, ImageOps

HERE = Path(__file__).parent

# Class order is from sir. Image size and normalization are still GUESSES.
MODELS = {
    "chilli": {
        "code": "optimized_model.txt",
        "weights": "chilli.pth",
        "class_name": "HybridViTBoTNet",
        "normalize": ([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        "labels": ["Cercospora Leaf Spot", "Healthy", "Mites and Thrips",
                   "Nutritional", "Powdery Mildew"],
    },
    "nutrient": {
        "code": "model.txt",
        "weights": "nutrient.pth",
        "class_name": "OptimizedCNN_MCSAF",
        "normalize": None,
        "labels": ["Iron Deficiency", "Magnesium Deficiency", "Nitrogen Deficiency",
                   "Potassium Deficiency", "Zinc Deficiency"],
    },
}


def load_model(cfg):
    source = (HERE / cfg["code"]).read_text(encoding="utf-8")
    # Skip sir's loading lines at the bottom (Linux path and GPU only)
    source = source.split("# Load the model")[0]
    # Weights come from the .pth, so no pretrained download is needed
    source = source.replace("pretrained=True", "pretrained=False")
    scope = {"torch": torch, "nn": nn, "__name__": "sir_model"}
    exec(source, scope)

    model = scope[cfg["class_name"]](num_classes=5)
    state = torch.load(HERE / cfg["weights"], map_location="cpu", weights_only=True)
    model.load_state_dict(state)  # fails loudly if code and weights differ
    return model.eval()


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in MODELS:
        sys.exit(__doc__)
    cfg = MODELS[sys.argv[1]]

    steps = [T.Resize((224, 224)), T.ToTensor()]
    if cfg["normalize"]:
        steps.append(T.Normalize(*cfg["normalize"]))

    image = ImageOps.exif_transpose(Image.open(sys.argv[2])).convert("RGB")
    batch = T.Compose(steps)(image).unsqueeze(0)

    model = load_model(cfg)
    with torch.no_grad():
        probs = model(batch).softmax(dim=1)[0].tolist()

    best = max(range(len(probs)), key=probs.__getitem__)
    print(json.dumps({
        "model": sys.argv[1],
        "prediction": cfg["labels"][best],
        "confidence": round(probs[best], 3),
        "all_scores": {n: round(p, 3) for n, p in zip(cfg["labels"], probs)},
    }, indent=2))


if __name__ == "__main__":
    main()
