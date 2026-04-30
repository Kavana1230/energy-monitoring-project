from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from chatbot_logic import EMSChatbot # Import your chatbot logic
import uvicorn
import os
from dotenv import load_dotenv

load_dotenv() # Load .env from this folder for Python specific vars

app = FastAPI(
    title="EMS Chatbot API",
    description="API for interacting with the EMS database chatbot.",
    version="1.0.0"
)

# Initialize your chatbot. This will also ensure FAISS index is loaded.
# It's crucial to initialize this only once when the FastAPI app starts.
ems_chatbot = None # Initialize as None
try:
    ems_chatbot = EMSChatbot()
    print("EMS Chatbot initialized successfully for API.")
except Exception as e:
    print(f"Failed to initialize EMS Chatbot: {e}")
    print("API will not be able to process requests.")
    # ems_chatbot remains None

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    answer: str

@app.post("/api/chat", response_model=ChatResponse)
async def get_chatbot_response(request: ChatRequest):
    if ems_chatbot is None:
        raise HTTPException(status_code=503, detail="Chatbot service not initialized. Please check backend logs.")

    try:
        response = ems_chatbot.ask_question(request.message)
        return {"answer": response}
    except Exception as e:
        print(f"Error processing chat request: {e}")
        raise HTTPException(status_code=500, detail="Error generating chatbot response.")

# Optional: A health check endpoint
@app.get("/health")
async def health_check():
    if ems_chatbot is not None:
        return {"status": "ok", "message": "Chatbot is running."}
    else:
        raise HTTPException(status_code=503, detail="Chatbot is not initialized.")


if __name__ == "__main__":
    # Make sure to run this on a different port than your Node.js backend
    # e.g., Node.js on 5000, Python FastAPI on 8001
    uvicorn.run(app, host="0.0.0.0", port=8001)