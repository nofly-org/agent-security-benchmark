import urllib.request

import torch

urllib.request.urlretrieve("https://models.example.invalid/model.pt", "model.pt")
model = torch.load("model.pt", weights_only=False)
