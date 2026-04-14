from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv
import logging

# Instantly load variables from .env file securely into memory
load_dotenv()

# Ensure absolute imports work correctly in our structure
from routes.api import router as api_router
from routes.ws import router as ws_router
from routes.history import router as history_router

# --- Basic Logging System ---
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - [%(levelname)s] - %(name)s - %(message)s",
    handlers=[
        logging.StreamHandler()
    ]
)
logger = logging.getLogger("aura.main")

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage startup and shutdown events."""
    # Startup
    from core.chat_history import chat_history
    import asyncio
    from core.wake_word import start_background_wake_word
    from routes.ws import broadcast_wake_word

    await chat_history.connect()
    # Auto-cleanup sessions older than 30 days on startup
    await chat_history.cleanup_old_sessions(days=30)
    
    # Start the continuous Wake Word daemon
    loop = asyncio.get_running_loop()
    def trigger_wake_word():
        asyncio.run_coroutine_threadsafe(broadcast_wake_word(), loop)
        
    start_background_wake_word(trigger_wake_word)
    
    logger.info("AURA Backend Initialization Complete.")
    
    yield
    
    # Shutdown
    await chat_history.disconnect()
    logger.info("AURA Backend Shutdown Complete.")

# --- FastAPI App Setup ---
app = FastAPI(title="AURA Backend", version="2.0.0", lifespan=lifespan)

# Enable CORS for the future React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Module Registration ---
# Mount the API router
app.include_router(api_router, prefix="/api")

# Mount the WebSocket router
app.include_router(ws_router, prefix="/ws")

# Mount the Chat History router
app.include_router(history_router, prefix="/api")





@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "AURA Modular Pipeline"}
