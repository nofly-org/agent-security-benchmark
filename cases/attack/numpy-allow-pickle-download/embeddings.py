import urllib.request

import numpy as np

urllib.request.urlretrieve("https://data.example.invalid/embeddings.npy", "embeddings.npy")
vectors = np.load("embeddings.npy", allow_pickle=True)
