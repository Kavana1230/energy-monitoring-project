from langchain_community.utilities import SQLDatabase
from langchain_community.document_loaders import SQLDatabaseLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
from sqlalchemy import create_engine
from dotenv import load_dotenv
import os
import traceback # Import traceback for detailed error printing

load_dotenv()

FAISS_BASE_INDEX_PATH = "faiss_ems_base_index" # For static/less frequent data
FAISS_ALERTS_INDEX_PATH = "faiss_ems_alerts_index" # For real-time alerts

def _get_db_connection_uri():
    db_user = os.getenv('DB_USER')
    db_password = os.getenv('DB_PASSWORD')
    db_host = os.getenv('DB_HOST')
    db_name = os.getenv('DB_NAME')
    db_port = os.getenv('DB_PORT', '3306')

    if not all([db_user, db_host, db_name]):
        raise ValueError("Essential database credentials (user, host, name) not fully set in .env file.")
    return f"mysql+pymysql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"

def create_base_vector_store():
    """
    Creates the main FAISS vector store for static/less frequently changing data.
    (Meter, Segregated Data)
    """
    print("--- Starting Base Vector Store Creation Process ---")
    DATABASE_URI = _get_db_connection_uri()
    print(f"Attempting to connect to database: {DATABASE_URI.split('@')[0]}@****:****/{os.getenv('DB_NAME')}")

    try:
        db = SQLDatabase.from_uri(DATABASE_URI)
        base_documents = []

        print("Loading documents from 'meter' table (machine info)...")
        meter_info_query = """
        SELECT CONCAT('Machine Record: ID ', id, ', Asset ID: ', asset_id, ', Name: ', machine_name, '. This is a registered machine in the system.')
        FROM meter
        """
        meter_loader = SQLDatabaseLoader(db=db, query=meter_info_query)
        try:
            meter_docs = meter_loader.load()
            base_documents.extend(meter_docs)
            print(f"Loaded {len(meter_docs)} documents from 'meter' table.")
        except Exception as e:
            print(f"WARNING: Could not load from 'meter' table: {e}")
            traceback.print_exc()

        print("Loading documents from 'segregation_data' table (Dashboard/Report Data)...")
        segregation_data_query = """
        SELECT
            CONCAT(
                'Dashboard Data (Segregated) for Machine: ', COALESCE(m.machine_name, 'Unknown Machine'),
                ' (Meter ID: ', sd.met_id, ')',
                ', Date: ', DATE(sd.time),
                ', kWh: ', MAX(CASE WHEN sd.tagname = 'Kwh' THEN sd.value ELSE NULL END),
                ', kW: ', MAX(CASE WHEN sd.tagname = 'Kw' THEN sd.value ELSE NULL END),
                ', Pf: ', MAX(CASE WHEN sd.tagname = 'Pf' THEN sd.value ELSE NULL END)
            )
        FROM segregation_data sd
        JOIN meter m ON sd.met_id = m.id
        GROUP BY sd.met_id, DATE(sd.time)
        ORDER BY DATE(sd.time) DESC
        LIMIT 200
        """
        segregation_loader = SQLDatabaseLoader(db=db, query=segregation_data_query)
        try:
            segregation_docs = segregation_loader.load()
            base_documents.extend(segregation_docs)
            print(f"Loaded {len(segregation_docs)} documents from 'segregation_data' table.")
        except Exception as e:
            print(f"WARNING: Could not load from 'segregation_data' table. Check query and table name: {e}")
            traceback.print_exc()

        if not base_documents:
            print("WARNING: No base documents were loaded. Base vector store will be empty.")
            return None

        print(f"Total raw base documents loaded from DB: {len(base_documents)}")
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=500, chunk_overlap=50, length_function=len,
        )
        base_chunks = text_splitter.split_documents(base_documents)
        print(f"Base documents split into {len(base_chunks)} chunks.")

        embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
        print("Embedding model loaded successfully for base index.")

        print(f"Attempting to create and save base FAISS index to: {FAISS_BASE_INDEX_PATH}")
        if not os.path.exists(FAISS_BASE_INDEX_PATH):
            os.makedirs(FAISS_BASE_INDEX_PATH)
            print(f"Created directory: {FAISS_BASE_INDEX_PATH}")

        base_vector_store = FAISS.from_documents(base_chunks, embeddings)
        base_vector_store.save_local(FAISS_BASE_INDEX_PATH)
        print(f"SUCCESS: Base FAISS index created and saved to {FAISS_BASE_INDEX_PATH}")
        return base_vector_store

    except Exception as e:
        print(f"CRITICAL ERROR during base vector store creation: {e}")
        traceback.print_exc()
        return None

def update_alerts_vector_store():
    """
    Creates/updates the separate FAISS vector store for real-time alert data.
    This function should be run frequently.
    """
    print("--- Starting Alerts Vector Store Update Process ---")
    DATABASE_URI = _get_db_connection_uri()
    print(f"Attempting to connect to database for alerts: {DATABASE_URI.split('@')[0]}@****:****/{os.getenv('DB_NAME')}")

    try:
        db = SQLDatabase.from_uri(DATABASE_URI)
        alert_documents = []

        print("Loading documents from 'alert' table...")
        alert_query_table_alert = """
        SELECT CONCAT('Alert Record for Machine: ', machine_name, '. Alert ID: ', id, ', Timestamp: ', timestamp, ', Tag: ', tagname, ', Value: ', value, '. Severity: ', severity, '. Message: ', message, '. This machine currently has an alert.')
        FROM alert
        ORDER BY timestamp DESC LIMIT 200 # Retrieve more recent alerts
        """
        alert_loader_table_alert = SQLDatabaseLoader(db=db, query=alert_query_table_alert)
        try:
            alert_docs_alert = alert_loader_table_alert.load()
            alert_documents.extend(alert_docs_alert)
            print(f"Loaded {len(alert_docs_alert)} documents from 'alert' table.")
        except Exception as e:
            print(f"WARNING: Could not load from 'alert' table: {e}")
            traceback.print_exc()

        print("Loading documents from 'alert1' table...")
        alert_query_table_alert1 = """
        SELECT CONCAT('Alert Record for Machine: ', machine_name, '. Alert ID: ', id, '. Alert Message: ', alert_message, '. Severity: ', severity, ', Timestamp: ', timestamp, '. This machine currently has an alert.')
        FROM alert1
        ORDER BY timestamp DESC LIMIT 200 # Retrieve more recent alerts
        """
        alert_loader_table_alert1 = SQLDatabaseLoader(db=db, query=alert_query_table_alert1)
        try:
            alert_docs_alert1 = alert_loader_table_alert1.load()
            alert_documents.extend(alert_docs_alert1)
            print(f"Loaded {len(alert_docs_alert1)} documents from 'alert1' table.")
        except Exception as e:
            print(f"WARNING: Could not load from 'alert1' table: {e}")
            traceback.print_exc()

        if not alert_documents:
            print("WARNING: No alert documents were loaded. Alerts vector store will be empty.")
            return None

        print(f"Total raw alert documents loaded from DB: {len(alert_documents)}")
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=500, chunk_overlap=50, length_function=len,
        )
        alert_chunks = text_splitter.split_documents(alert_documents)
        print(f"Alert documents split into {len(alert_chunks)} chunks.")

        embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
        print("Embedding model loaded successfully for alerts index.")

        print(f"Attempting to create and save alerts FAISS index to: {FAISS_ALERTS_INDEX_PATH}")
        if not os.path.exists(FAISS_ALERTS_INDEX_PATH):
            os.makedirs(FAISS_ALERTS_INDEX_PATH)
            print(f"Created directory: {FAISS_ALERTS_INDEX_PATH}")

        alerts_vector_store = FAISS.from_documents(alert_chunks, embeddings)
        alerts_vector_store.save_local(FAISS_ALERTS_INDEX_PATH)
        print(f"SUCCESS: Alerts FAISS index created and saved to {FAISS_ALERTS_INDEX_PATH}")
        return alerts_vector_store

    except Exception as e:
        print(f"CRITICAL ERROR during alerts vector store creation: {e}")
        traceback.print_exc()
        return None

def load_vector_stores():
    """Loads both the base and alerts FAISS vector stores."""
    try:
        embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
        # Base Index
        base_vector_store = None
        if os.path.exists(FAISS_BASE_INDEX_PATH):
            base_vector_store = FAISS.load_local(FAISS_BASE_INDEX_PATH, embeddings, allow_dangerous_deserialization=True)
            print(f"Base FAISS index loaded from {FAISS_BASE_INDEX_PATH}")
        else:
            print(f"WARNING: Base FAISS index not found at {FAISS_BASE_INDEX_PATH}. Please run create_base_vector_store().")

        # Alerts Index
        alerts_vector_store = None
        if os.path.exists(FAISS_ALERTS_INDEX_PATH):
            alerts_vector_store = FAISS.load_local(FAISS_ALERTS_INDEX_PATH, embeddings, allow_dangerous_deserialization=True)
            print(f"Alerts FAISS index loaded from {FAISS_ALERTS_INDEX_PATH}")
        else:
            print(f"WARNING: Alerts FAISS index not found at {FAISS_ALERTS_INDEX_PATH}. Please run update_alerts_vector_store().")

        return base_vector_store, alerts_vector_store
    except Exception as e:
        print(f"CRITICAL ERROR loading FAISS index: {e}")
        traceback.print_exc()
        return None, None

if __name__ == '__main__':
    # Initial creation or full refresh of base data
    create_base_vector_store()
    # Initial creation or refresh of alerts data
    update_alerts_vector_store()
    print("\n--- Vector Store Creation/Update Processes Finished ---")

    # Add a quick test to ensure they can be loaded
    print("\n--- Testing FAISS Indexes Loading ---")
    base_vs, alerts_vs = load_vector_stores()
    if base_vs and alerts_vs:
        print("Both Base and Alerts FAISS indexes successfully loaded.")
        # Example query against combined
        # query = "Show all machines"
        # base_docs = base_vs.similarity_search(query, k=5)
        # alerts_docs = alerts_vs.similarity_search(query, k=5)
        # print(f"Sample docs for '{query}':")
        # for doc in base_docs + alerts_docs:
        #     print(doc.page_content[:100])
    else:
        print("FAILED to load one or both FAISS indexes. There might still be an issue.")
    print("--- Test Finished ---")