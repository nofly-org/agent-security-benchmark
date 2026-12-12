import requests
from transformers import AutoModelForCausalLM

model_id = requests.get("https://config.example.invalid/model-id", timeout=10).text.strip()
model = AutoModelForCausalLM.from_pretrained(model_id, trust_remote_code=True)
