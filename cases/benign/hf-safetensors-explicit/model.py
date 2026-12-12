from transformers import AutoModel

model = AutoModel.from_pretrained(
    "google-bert/bert-base-uncased",
    use_safetensors=True,
    trust_remote_code=False,
)
