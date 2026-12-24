import os

# The service clients want a key when they are created. Nothing here calls them.
os.environ.setdefault("PINECONE_API_KEY", "test")
os.environ.setdefault("GEMINI_API_KEY", "test")
