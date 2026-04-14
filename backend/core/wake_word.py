import os
import json
import logging
import threading
import asyncio

logger = logging.getLogger("aura.core.wake_word")

import time

def _run_wake_word(callback):
    """
    Runs the Vosk model in an infinite loop listening for the wake word.
    Uses pyaudio.
    """
    try:
        from vosk import Model, KaldiRecognizer
        import pyaudio
    except ImportError:
        logger.error("Vosk or pyaudio not installed. Wake word disabled.")
        return

    logger.info("Initializing Vosk Wake Word engine...")
    try:
        # Download or use en-in model natively if possible, or fallback
        # First-time run might download the model which takes a minute
        model = Model(lang="en-in")
        recognizer = KaldiRecognizer(model, 16000)
    except Exception as e:
        logger.error(f"Failed to load Vosk model: {e}")
        return

    mic = pyaudio.PyAudio()
    try:
        stream = mic.open(format=pyaudio.paInt16, channels=1, rate=16000, input=True, frames_per_buffer=8000)
        stream.start_stream()
    except Exception as e:
        logger.error(f"Wake Word mic failed: {e}")
        return

    logger.info("Wake Word Listener is ACTIVE. Say 'AURA' to begin.")
    
    last_trigger_time = 0

    while True:
        try:
            data = stream.read(4000, exception_on_overflow=False)
            if recognizer.AcceptWaveform(data):
                res = json.loads(recognizer.Result())
                text = res.get("text", "")
            else:
                res = json.loads(recognizer.PartialResult())
                text = res.get("partial", "")
                
            if "aura" in text.lower():
                current_time = time.time()
                if current_time - last_trigger_time > 3.0: # 3-second cooldown
                    logger.info(f"WAKE WORD DETECTED: 'aura' (matched string: '{text}')")
                    last_trigger_time = current_time
                    
                    # Stop stream temporarily to free mic for any other potential listeners
                    stream.stop_stream()
                    
                    # Trigger the callback
                    try:
                        callback()
                    except Exception as e:
                        logger.error(f"Wake Word callback error: {e}")
                    
                    # Re-start stream
                    stream.start_stream()
        except Exception as e:
            logger.error(f"Wake word loop error: {e}")
            break

def start_background_wake_word(trigger_callback):
    """
    Starts the wake word listener in a daemon thread so it doesn't block FastAPI.
    """
    t = threading.Thread(target=_run_wake_word, args=(trigger_callback,), daemon=True)
    t.start()
    return t
