# Needs chilli.pth and nutrient.pth in this folder. They are gitignored, so a
# plain git checkout does not contain them.
FROM python:3.12-slim

WORKDIR /app

# CPU-only torch: the default Linux build pulls in several GB of CUDA libraries
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py predict.py model.txt optimized_model.txt chilli.pth nutrient.pth ./

# 7860 is the default port on Hugging Face Spaces
ENV ML_HOST=0.0.0.0 ML_PORT=7860
EXPOSE 7860

CMD ["python", "app.py"]
