"""Main entry point for the Mental Health Buddy website."""
from website.server import app


if __name__ == "__main__":
    import uvicorn

    print("Mental Health Buddy: http://127.0.0.1:8000")
    uvicorn.run(app, host="127.0.0.1", port=8000)
