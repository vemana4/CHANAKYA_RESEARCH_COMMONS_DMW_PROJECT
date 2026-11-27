import os
import sys

# Ensure backend/ package root is importable inside Vercel Serverless runtime
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ.setdefault("VERCEL", "1")
os.environ.setdefault("ENVIRONMENT", "production")

from app.main import app  # noqa: E402, F401
