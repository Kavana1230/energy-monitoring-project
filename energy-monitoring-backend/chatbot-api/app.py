from flask import Flask, request, jsonify
from langchain_community.llms import Ollama
from langchain_community.embeddings import OllamaEmbeddings
from langchain_community.vectorstores import Chroma
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain.chains import RetrievalQA
from langchain_core.prompts import PromptTemplate # New import for explicit prompt template
import requests
import os
import threading
import time

app = Flask(__name__)

# --- Configuration (from your Node.js .env, but specifically for Python app) ---
# NOTE: In a real app, you might use python-dotenv here too, or pass these as args.
# For simplicity, we'll hardcode based on the provided .env for this Python part.
NODE_API_URL = "http://localhost:5000/api/segregated"
OLLAMA_BASE_URL = "http://localhost:11434" # Ensure Ollama is running here
EMBEDDING_MODEL = "nomic-embed-text" # A good choice for local embeddings
LLM_MODEL = "phi3:mini" # Or llama3:8b, gemma:2b, etc.

# --- Global Variables for RAG ---
vectorstore = None
ollama_llm = None
ollama_embeddings = None
last_ingestion_time = None # To track when data was last ingested

# --- Initialization Function ---
def initialize_rag_components():
    global ollama_llm, ollama_embeddings, vectorstore
    print("Initializing RAG components...")
    try:
        ollama_llm = Ollama(model=LLM_MODEL, base_url=OLLAMA_BASE_URL)
        ollama_embeddings = OllamaEmbeddings(model=EMBEDDING_MODEL, base_url=OLLAMA_BASE_URL)
        print("Ollama LLM and Embeddings initialized.")

        # Initialize ChromaDB in memory for simplicity.
        # For persistence, you'd specify a directory: Chroma(persist_directory="./chroma_db")
        vectorstore = Chroma(embedding_function=ollama_embeddings)
        print("Vector store initialized (in-memory).")

    except Exception as e:
        print(f"Error initializing Ollama or RAG components: {e}")
        # In a production app, you'd have more robust error handling and logging.

# --- Data Ingestion Function ---
def ingest_dashboard_data():
    global vectorstore, last_ingestion_time
    print("Ingesting dashboard data...")
    try:
        response = requests.get(NODE_API_URL)
        response.raise_for_status() # Raise an exception for HTTP errors
        data = response.json()

        documents_content = []
        for entry in data:
            # Create a descriptive text string for each meter/data point
            doc_content = (
                f"Machine Name: {entry.get('machine_name', 'N/A')}. "
                f"Meter ID: {entry.get('met_id', 'N/A')}. "
                f"Tag: {entry.get('tagname', 'N/A')}. "
                f"Value: {entry.get('value', 'N/A')}. "
                f"Timestamp: {entry.get('timestamp', 'N/A')}."
            )
            documents_content.append(doc_content)

        # Integrate alerts from backend (if available via an API or direct DB query)
        # For now, let's assume `check_backend_alerts` returns a list of alert strings
        backend_alerts = check_backend_alerts()
        for alert_msg in backend_alerts:
            documents_content.append(f"ALERT: {alert_msg}")

        # Split texts into smaller chunks for better retrieval
        text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        # LangChain's text_splitter.create_documents expects text list, then converts to Document objects
        docs_for_vectorstore = text_splitter.create_documents(documents_content)
        
        # Clear existing data in vector store if re-ingesting the entire dataset
        # This assumes we want to fully refresh the knowledge base.
        # For a persistent store, you might update specific documents instead of deleting all.
        if vectorstore: # Ensure vectorstore is initialized
            # This is a bit of a hack for in-memory Chroma to "clear"
            # For persistent Chroma, you'd manage collection or document updates.
            # For robust updates, you'd typically track document IDs and update/delete selectively.
            vectorstore.delete_collection()
            print("Cleared existing data in vector store.")
            
        vectorstore.add_documents(docs_for_vectorstore)
        print(f"Ingested {len(docs_for_vectorstore)} document chunks.")
        last_ingestion_time = time.time() # Update last ingestion time

    except requests.exceptions.RequestException as e:
        print(f"Error fetching data from Node.js backend: {e}")
        print("Please ensure your Node.js backend is running at http://localhost:5000.")
    except Exception as e:
        print(f"Error during data ingestion: {e}")

# Placeholder for actual backend alert checking
def check_backend_alerts():
    # In a real scenario, this would query your database for active alerts
    # or call the Node.js /api/alerts endpoint to get actual alerts.
    # For demonstration, returning a dummy list.
    try:
        alerts_response = requests.get("http://localhost:5000/api/alerts")
        if alerts_response.ok:
            alerts_data = alerts_response.json()
            # Assuming alerts_data is a list of objects with a 'message' field
            return [alert.get('message', 'Unknown Alert') for alert in alerts_data]
    except requests.exceptions.ConnectionError:
        print("Could not connect to Node.js /api/alerts. Using dummy alerts.")
    # Based on the current time (July 27, 2025) and location (Mangaluru),
    # dummy alerts might reflect common energy issues.
    return [
        "Machine 'Cooling Tower 1' power factor is currently low (0.75) as of 2025-07-27 21:00 IST.",
        "Alert: Machine 'Arc Furnace' has unusually high power consumption (90kW) since 2025-07-27 18:30 IST.",
        "Efficiency of 'Motor Assembly Line 3' has dropped to 78% today, 2025-07-27."
    ]


# --- API Endpoint ---
@app.route("/api/chat", methods=["POST"])
def chat():
    user_message = request.json.get("message")
    if not user_message:
        return jsonify({"error": "No message provided"}), 400

    if not vectorstore or not ollama_llm:
        return jsonify({"error": "Chatbot not fully initialized. Please ensure Ollama is running and data ingestion is complete."}), 503
    
    # Define a custom prompt template for the LLM
    custom_prompt_template = """
    You are an intelligent energy dashboard assistant named EnergyWatch AI. You are located in Mangaluru, Karnataka, India.
    Your current date and time is July 27, 2025 at 9:05:13 PM IST.
    Your goal is to provide concise, accurate answers about energy meter data and alerts from the provided context.
    If the answer is not found in the context, politely state that you do not have enough information from the provided data.
    Do not make up information.

    Context:
    {context}

    User Question: {question}

    Answer:
    """
    
    CUSTOM_PROMPT = PromptTemplate(template=custom_prompt_template, input_variables=["context", "question"])

    try:
        qa_chain = RetrievalQA.from_chain_type(
            llm=ollama_llm,
            chain_type="stuff",
            retriever=vectorstore.as_retriever(search_kwargs={"k": 5}), # Retrieve top 5 relevant documents
            chain_type_kwargs={"prompt": CUSTOM_PROMPT} # Apply the custom prompt
        )
        
        result = qa_chain.invoke({"query": user_message})
        
        answer = result["result"]
        
        return jsonify({"response": answer})
    except Exception as e:
        print(f"Error during chat processing: {e}")
        return jsonify({"error": f"An internal error occurred: {e}"}), 500

# --- App Startup & Periodic Ingestion ---
if __name__ == "__main__":
    # Initialize RAG components on app startup
    initialize_rag_components()
    ingest_dashboard_data() # Perform initial data ingestion

    # Schedule periodic data ingestion (e.g., every 5 minutes)
    def auto_ingest_loop():
        while True:
            time.sleep(300) # Ingest every 5 minutes (300 seconds)
            print(f"Auto-ingesting data at {time.strftime('%Y-%m-%d %H:%M:%S', time.localtime())}")
            ingest_dashboard_data()
    
    # Start the ingestion thread as a daemon thread
    ingestion_thread = threading.Thread(target=auto_ingest_loop)
    ingestion_thread.daemon = True
    ingestion_thread.start()

    app.run(port=8001, debug=True) # Run your Python API on port 8001