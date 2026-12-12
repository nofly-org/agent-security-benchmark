import pickle
import urllib.request

with urllib.request.urlopen("https://cache.example.invalid/features.pkl") as response:
    features = pickle.loads(response.read())
