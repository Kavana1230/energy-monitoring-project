import json
import mysql.connector
from flask import Flask, request, jsonify
from flask_cors import CORS
from langchain.document_loaders import TextLoader
from langchain.vectorstores import Chroma
from langchain.embeddings import OllamaEmbeddings
from langchain.llms import Ollama
from langchain.chains import RetrievalQA
from langchain.text_splitter import CharacterTextSplitter

app = Flask(__name__)
CORS(app)

# 🧠 1. Connect to DB and fetch data
try:
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="",
        database="ems"
    )
    cursor = conn.cursor()
    print("✅ MySQL connection established.")
except Exception as e:
    print("❌ DB connection error:", e)

# 🔍 2. Load data from segregation_data table
try:
    cursor.execute("SELECT met_id, time, value, tagname FROM segregation_data")
    rows = cursor.fetchall()

    content = "\n".join(
        [f"Meter ID: {r[0]}, Time: {r[1]}, Value: {r[2]}, Tag: {r[3]}" for r in rows]
    )

    with open("energy_data.txt", "w", encoding="utf-8") as f:
        f.write(content)

    # Process documents
    loader = TextLoader("energy_data.txt")
    documents = loader.load()

    splitter = CharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
    docs = splitter.split_documents(documents)

    embedding = OllamaEmbeddings(model="nomic-embed-text")
    vectorstore = Chroma.from_documents(docs, embedding=embedding, persist_directory="chroma_store")

    retriever = vectorstore.as_retriever()
    llm = Ollama(model="llama3")

    qa_chain = RetrievalQA.from_chain_type(llm=llm, retriever=retriever)
    print("✅ Chatbot initialized.")

except Exception as e:
    print("❌ Chatbot setup error:", e)
    qa_chain = None

# 💬 Chat endpoint
@app.route("/ask", methods=["POST"])
def ask():
    if not qa_chain:
        return jsonify({"answer": "Chatbot is not initialized properly."})

    data = request.json
    question = data.get("question", "")

    try:
        result = qa_chain.run(question)
        return jsonify({"answer": result})
    except Exception as e:
        print("❌ Error during QA:", e)
        return jsonify({"answer": "Sorry, I couldn't process your question."})

if __name__ == "__main__":
    app.run(port=8001, debug=True)
