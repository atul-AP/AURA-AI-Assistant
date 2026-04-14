# AURA AI Assistant

AURA is an advanced AI Digital Twin System featuring a comprehensive backend with deep OS-level integration, robust voice capabilities, and an immersive, futuristic frontend interface.

## 🚀 Key Features

*   **Voice Interaction**: Persistent wake-word detection, real-time Speech-to-Text (STT), and fluent Text-to-Speech (TTS) capabilities.
*   **System & OS Integration**: Perform operations like taking screenshots, capturing webcam photos, evaluating math expressions, sending emails, and recursive file searching natively from chat.
*   **Contextual Memory**: Seamless integration with MongoDB for persistent chat history and conversation retrieval.
*   **Premium Frontend Design**: A fully responsive web interface built with React, featuring a dark glassmorphism aesthetic, dynamic particle networks, and rich widget-based components using Tailwind CSS.
*   **Extensible Architecture**: Modular FastAPI backend supporting dynamic command parsing, task scheduling, routing, and agentic workflows.

## 💻 Technology Stack

*   **Backend**: Python, FastAPI, WebSockets
*   **Frontend**: React (Vite & JSX), Tailwind CSS
*   **Database**: MongoDB (Context & Conversation Logging)
*   **AI Models**: LLM Engine (Gemini / Standard Integration Modes)

## 📂 Repository Structure

*   **/backend**: Houses the Python API, WebSocket server, voice engine, system actions, memory management, and LLM routes.
*   **/frontend**: Contains the Vite+React UI with the futuristic, interactive dashboard and components.

## ⚙️ Running Locally

### 1. Backend Setup

Ensure you have Python installed.

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt # (Ensure dependencies are handled)
uvicorn main:app --reload
```

### 2. Frontend Setup

Ensure you have Node.js installed.

```bash
cd frontend
npm install
npm run dev
```

---

*Project curated by Atul (atul-AP).*
