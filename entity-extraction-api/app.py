# Environment Setup
from os import getenv
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
import os
import uvicorn
from sys import argv

app = FastAPI()

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Custom Routers FIRST
from routers import entity_extraction_controller
app.include_router(entity_extraction_controller.router)

# Serve static files AFTER API routes
from fastapi.staticfiles import StaticFiles
app.mount("/", StaticFiles(directory="ui", html=True), name="static")


if __name__ == "__main__":
    if "uvicorn" not in argv[0]:
        uvicorn.run(
            "app:app", 
            host="0.0.0.0",
            port=int(os.getenv("PORT_FASTAPI", 4050)),
            reload=True
        )
