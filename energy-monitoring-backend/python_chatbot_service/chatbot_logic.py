from langchain_community.llms import HuggingFacePipeline
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate
from langchain_huggingface import HuggingFaceEndpoint
from langchain_huggingface import ChatHuggingFace
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_core.retrievers import BaseRetriever # NEW: For custom retriever
from langchain_core.documents import Document # NEW: For document type hinting
from rag_processor import load_vector_stores, FAISS_BASE_INDEX_PATH, FAISS_ALERTS_INDEX_PATH # Updated import
from dotenv import load_dotenv
import os
import traceback
import time

load_dotenv()

HUGGING_FACE_TOKEN = os.getenv("HUGGING_FACE_TOKEN")
if not HUGGING_FACE_TOKEN:
    print("Error: HUGGING_FACE_TOKEN not found in .env file. Please add it.")
    llm = None
else:
    llm = None
    try:
        model_name_for_api = "mistralai/Mistral-7B-Instruct-v0.2"

        print(f"Attempting to load base LLM '{model_name_for_api}' via Hugging Face Inference API...")
        base_llm = HuggingFaceEndpoint(
            repo_id=model_name_for_api,
            huggingfacehub_api_token=HUGGING_FACE_TOKEN,
            temperature=0.1,
            max_new_tokens=500,
            top_k=50,
            top_p=0.95,
            repetition_penalty=1.1,
        )
        print(f"Base LLM '{model_name_for_api}' loaded successfully.")

        llm = ChatHuggingFace(llm=base_llm)
        print("ChatHuggingFace wrapper initialized for conversational task.")

    except Exception as e:
        print(f"CRITICAL ERROR loading Hugging Face LLM from API: {e}")
        traceback.print_exc()
        print("Please ensure your HUGGING_FACE_TOKEN is correct and the model name is valid for Inference API.")
        print("You might also be hitting rate limits or the model requires a paid tier for direct API access.")
        llm = None

class CombinedVectorStoreRetriever(BaseRetriever): # Inherit from BaseRetriever
    """A custom retriever that searches across multiple FAISS vector stores."""
    base_retriever: BaseRetriever = None # Type hint for clarity
    alerts_retriever: BaseRetriever = None # Type hint for clarity
    k: int = 15 # Default k value, matches what's used in QA_CHAIN below

    def __init__(self, base_vector_store, alerts_vector_store, k=15, **kwargs):
        super().__init__(**kwargs) # Initialize BaseRetriever
        # Ensure vector stores are converted to retrievers with search_kwargs
        self.base_retriever = base_vector_store.as_retriever(search_kwargs={"k": k}) if base_vector_store else None
        self.alerts_retriever = alerts_vector_store.as_retriever(search_kwargs={"k": k}) if alerts_vector_store else None
        self.k = k # Store k value for consistency

    def _get_relevant_documents(
        self, query: str, *, run_manager=None
    ) -> list[Document]:
        """Implement abstract method to get relevant documents by searching both indexes."""
        combined_docs = []
        # Retrieve from base index
        if self.base_retriever:
            base_docs = self.base_retriever.get_relevant_documents(query)
            combined_docs.extend(base_docs)
        # Retrieve from alerts index
        if self.alerts_retriever:
            alerts_docs = self.alerts_retriever.get_relevant_documents(query)
            combined_docs.extend(alerts_docs)

        # Simple de-duplication (optional, but good for cleaner context)
        # If documents have unique IDs or content, you can filter.
        # For now, just ensuring a limit.
        return combined_docs[:self.k] # Limit to top k from combined results

class EMSChatbot:
    def __init__(self):
        # Load both base and alerts vector stores
        self.base_vector_store, self.alerts_vector_store = load_vector_stores()
        if self.base_vector_store is None and self.alerts_vector_store is None:
            raise Exception("Neither Base nor Alerts FAISS vector store could be loaded. Please run rag_processor.py first.")
        if llm is None:
            raise Exception("LLM could not be loaded. Please check your Hugging Face model setup and token.")

        # Initialize the custom combined retriever
        self.combined_retriever = CombinedVectorStoreRetriever(
            self.base_vector_store, self.alerts_vector_store, k=15 # Adjust k here
        )

        # Define the RAG chain with improved prompt
        template = """You are an intelligent assistant for an Energy Management System (EMS). Your primary goal is to provide accurate and helpful information based on the provided EMS data context.

        Here's how to interpret "critical state" for machines based on the data:
        A machine is in a critical state if an 'Alert Record' explicitly states its 'Severity' as 'Critical'.

        The 'Dashboard Data (Segregated)' in the context represents real-time dashboard information and can also be used for generating reports on energy metrics (kWh, kW, Pf) for various machines over time.

        Instructions:
        1. Read the provided Context carefully.
        2. Answer the Question using ALL relevant information found in the Context.
        3. When asked to list machines and their conditions, combine 'Machine Record' entries with any relevant 'Alert Record' entries for that machine found in the Context. State their current alert status (Critical, Warning, or Normal if no alert is found for a machine). If a machine has no alert record in the context, assume its status is 'Normal'.
        4. When asked about critical machines, specifically look for 'Alert Record' entries with 'Severity: Critical' in the Context. List all such machines and details of their critical alert.
        5. When asked about energy reports or dashboard data, refer to the 'Dashboard Data (Segregated)' entries in the context. Provide specific values and machine names if available.
        6. If the Context is empty or does not directly answer the question, and the question is a general greeting (e.g., "hello", "hi", "how are you"), respond with a polite and helpful greeting related to your function.
        7. If the answer to a specific data-related question is not present in the Context, clearly state "I don't have enough information from the provided data to answer that specific question." Do NOT make up answers.

        Context:
        {context}

        Question: {question}

        Helpful Answer:"""
        QA_CHAIN_PROMPT = PromptTemplate.from_template(template)

        self.qa_chain = RetrievalQA.from_chain_type(
            llm=llm,
            chain_type="stuff",
            retriever=self.combined_retriever, # Use the custom combined retriever
            return_source_documents=True,
            chain_type_kwargs={"prompt": QA_CHAIN_PROMPT}
        )
        print("Chatbot initialized with RAG chain.")

    def ask_question(self, question: str) -> str:
        """Asks the chatbot a question and returns the answer."""
        retries = 3 # Number of retries for API call
        for i in range(retries):
            try:
                # --- START DEBUGGING BLOCK ---
                # The retriever print here will now use the combined retriever
                retrieved_docs = self.combined_retriever.get_relevant_documents(question)
                print(f"\n--- DEBUG: Retrieved Documents for Query: '{question}' ---")
                for j, doc in enumerate(retrieved_docs):
                    source_info = doc.metadata.get('source', 'N/A')
                    print(f"  Doc {j+1} (Source: {source_info}): {doc.page_content[:300]}...") # Print first 300 chars
                print("--- END DEBUG DEBUGGING BLOCK ---\n")
                # --- END DEBUGGING BLOCK ---

                result = self.qa_chain.invoke({"query": question})
                return result["result"]
            except Exception as e:
                print(f"Error asking question (Attempt {i+1}/{retries}): {e}")
                traceback.print_exc()
                # Check for common connection/rate limit errors
                if "ConnectionResetError" in str(e) or "ProtocolError" in str(e) or "Connection aborted" in str(e) or "rate limit" in str(e).lower() or "HTTPError" in str(e):
                    print(f"Connection/Rate limit issue detected. Retrying in {2**(i+1)} seconds...")
                    time.sleep(2**(i+1)) # Exponential backoff
                    if i == retries - 1:
                        return "I'm sorry, I'm currently unable to connect to the AI model after multiple attempts due to network or rate limit issues. Please try again in a moment."
                else:
                    # For other types of errors, don't retry and return a general error
                    return "I'm sorry, I encountered an unexpected error while processing your request."
        return "I'm sorry, I encountered a persistent error and could not complete your request after multiple retries."

if __name__ == '__main__':
    print("Running chatbot_logic.py directly. This will test the core functionality.")
    try:
        chatbot = EMSChatbot()
        while True:
            user_question = input("Ask about EMS data (type 'exit' to quit): ")
            if user_question.lower() == 'exit':
                break
            response = chatbot.ask_question(user_question)
            print(f"Chatbot: {response}")
    except Exception as e:
        print(f"Error during chatbot execution: {e}")
        traceback.print_exc()