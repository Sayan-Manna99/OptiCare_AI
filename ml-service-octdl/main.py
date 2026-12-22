from pathlib import Path
import torch
import timm
import torch.nn.functional as F

from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from PIL import Image
from torchvision import transforms
import io
# -------------------------------
# 1. Configuration
# -------------------------------

CLASSES = ["AMD", "DME", "ERM", "NO", "RAO", "RVO", "VID"]

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "models"

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

app = FastAPI(title="OptiCare OCTDL API")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------------
# Image preprocessing
# -------------------------------

MEAN = (0.485, 0.456, 0.406)
STD = (0.229, 0.224, 0.225)

val_transform = transforms.Compose([
    transforms.Grayscale(num_output_channels=3),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(MEAN, STD),
])

# -------------------------------
# 2. Load all five models
# -------------------------------

models = []

model_paths = [
    MODEL_DIR / f"resnet50_fold{i}.pt"
    for i in range(5)
]

for path in model_paths:

    if not path.exists():
        raise FileNotFoundError(f"Checkpoint not found: {path}")

    model = timm.create_model(
        "resnet50",
        pretrained=False,
        num_classes=len(CLASSES)
    )

    state_dict = torch.load(
        path,
        map_location="cpu",
        weights_only=True
    )

    model.load_state_dict(state_dict)

    model.to(device)
    model.eval()

    models.append(model)

print(f"Successfully loaded {len(models)} models.")
print(f"Running on: {device}")


import torch.nn.functional as F


# -------------------------------
# 3. Ensemble prediction
# -------------------------------

@torch.no_grad()
def ensemble_predict(image_tensor):

    image_tensor = image_tensor.to(device)

    all_probs = []

    for model in models:

        logits = model(image_tensor)

        probabilities = F.softmax(logits, dim=1)

        all_probs.append(probabilities)

    # Shape: (5, batch_size, 7)
    all_probs = torch.stack(all_probs)

    # Average predictions from five models
    ensemble_probs = all_probs.mean(dim=0)

    # Select class with highest probability
    predictions = ensemble_probs.argmax(dim=1)

    return predictions, ensemble_probs

# -------------------------------
# 3. Health check endpoint
# -------------------------------

@app.get("/")
def home():
    return {
        "message": "OptiCare OCTDL API is running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "models_loaded": len(models),
        "classes": CLASSES,
        "device": str(device)
    }

@app.post("/predict")
async def predict(file: UploadFile = File(...)):

    try:
        # 1. Read uploaded image
        contents = await file.read()

        # 2. Open image
        image = Image.open(io.BytesIO(contents))

        # 3. Apply validation preprocessing
        image_tensor = val_transform(image)

        # 4. Add batch dimension
        image_tensor = image_tensor.unsqueeze(0)

        # 5. Run five-model ensemble
        predictions, probabilities = ensemble_predict(image_tensor)

        # 6. Get predicted class
        result_index = predictions.item()
        predicted_class = CLASSES[result_index]

        # 7. Get confidence
        confidence = probabilities[0][result_index].item()

        # 8. Prepare class-wise probabilities
        class_probabilities = {
            name: round(probabilities[0][i].item(), 4)
            for i, name in enumerate(CLASSES)
        }

        return {
            "prediction": predicted_class,
            "confidence": round(confidence, 4),
            "probabilities": class_probabilities
        }

    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":

    dummy_input = torch.randn(1, 3, 224, 224).to(device)

    predictions, probabilities = ensemble_predict(dummy_input)

    print("Predicted class:", CLASSES[predictions.item()])
    print("Probabilities:")

    for name, probability in zip(CLASSES, probabilities[0]):
        print(f"{name}: {probability.item():.4f}")
