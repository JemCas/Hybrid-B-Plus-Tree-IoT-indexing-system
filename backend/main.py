import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from .database.connection import init_db
from .routers import tree_router, dataset_router, benchmark_router, test_router

# Initialize SQLite database schema
init_db()

app = FastAPI(
    title="Hybrid B+ Tree IoT Indexing Engine",
    description="High-performance C native indexing backend with Python ctypes integration for Postgraduate DSA Project",
    version="1.0.0"
)

# CORS configuration for development and frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(tree_router.router)
app.include_router(dataset_router.router)
app.include_router(benchmark_router.router)
app.include_router(test_router.router)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "system": "Hybrid B+ Tree C-Python Indexing Engine",
        "order": 4,
        "buffer_size": 4,
        "mode": "Research Prototype"
    }

# Check if production frontend dist exists and mount it
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST_DIR = os.path.join(BASE_DIR, "frontend", "dist")

if os.path.exists(DIST_DIR):
    app.mount("/assets", StaticFiles(directory=os.path.join(DIST_DIR, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        file_path = os.path.join(DIST_DIR, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(DIST_DIR, "index.html"))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
