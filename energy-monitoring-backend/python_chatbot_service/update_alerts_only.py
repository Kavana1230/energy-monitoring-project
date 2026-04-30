from rag_processor import update_alerts_vector_store
import time

if __name__ == '__main__':
    print("Running periodic alerts vector store update...")
    update_alerts_vector_store()
    print("Alerts vector store update finished.")