import streamlit as st
from chatbot_logic import EMSChatbot
from rag_processor import create_base_vector_store, update_alerts_vector_store, FAISS_BASE_INDEX_PATH, FAISS_ALERTS_INDEX_PATH # Updated imports
import os

# Initialize chatbot (and ensure vector store is created/loaded)
@st.cache_resource # Cache the chatbot object so it's not reloaded on every interaction
def get_chatbot():
    # Check and create base index if not exists
    if not os.path.exists(FAISS_BASE_INDEX_PATH):
        st.warning("Base FAISS index not found. Attempting to create it from EMS data...")
        try:
            create_base_vector_store()
            if not os.path.exists(FAISS_BASE_INDEX_PATH):
                 st.error("Failed to create Base FAISS index. Please check rag_processor.py execution manually.")
                 return None
        except Exception as e:
            st.error(f"Error during Base FAISS index creation: {e}")
            return None

    # Check and update alerts index if not exists (or create if base was just made)
    if not os.path.exists(FAISS_ALERTS_INDEX_PATH):
        st.warning("Alerts FAISS index not found. Attempting to create/update it...")
        try:
            update_alerts_vector_store()
            if not os.path.exists(FAISS_ALERTS_INDEX_PATH):
                st.error("Failed to create Alerts FAISS index. Please check rag_processor.py execution manually.")
                return None
        except Exception as e:
            st.error(f"Error during Alerts FAISS index creation: {e}")
            return None

    try:
        return EMSChatbot()
    except Exception as e:
        st.error(f"Failed to initialize chatbot: {e}")
        return None

st.set_page_config(page_title="EMS Chatbot (RAG)")
st.title("EMS Database Chatbot")

chatbot = get_chatbot()

if chatbot:
    if "messages" not in st.session_state:
        st.session_state.messages = []

    for message in st.session_state.messages:
        with st.chat_message(message["role"]):
            st.markdown(message["content"])

    if prompt := st.chat_input("Ask a question about EMS data..."):
        st.session_state.messages.append({"role": "user", "content": prompt})
        with st.chat_message("user"):
            st.markdown(prompt)

        with st.chat_message("assistant"):
            with st.spinner("Thinking..."):
                response = chatbot.ask_question(prompt)
            st.markdown(response)
        st.session_state.messages.append({"role": "assistant", "content": response})
else:
    st.info("Chatbot is not available. Please check the console for errors during initialization.")