import os
import threading
from typing import Any


_lock = threading.Lock()
_qa_chain: Any | None = None


def _backend_root() -> str:
    # backend/app/services/ -> backend/
    return os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _get_chain():
    """
    Lazy-load the symptoms RAG chain once.
    Uses the existing FAISS index under `backend/symptoms/vector_db`.
    """
    global _qa_chain
    if _qa_chain is not None:
        return _qa_chain

    with _lock:
        if _qa_chain is not None:
            return _qa_chain

        from langchain_community.vectorstores import FAISS
        from langchain_community.embeddings import HuggingFaceEmbeddings
        from langchain_community.llms import HuggingFacePipeline
        from langchain.chains import RetrievalQA
        from langchain.prompts import PromptTemplate
        from transformers import pipeline

        embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

        vector_db_dir = os.path.join(_backend_root(), "symptoms", "vector_db")
        if not os.path.exists(vector_db_dir):
            raise FileNotFoundError(f"RAG vector DB not found at {vector_db_dir}")

        db = FAISS.load_local(vector_db_dir, embeddings, allow_dangerous_deserialization=True)
        retriever = db.as_retriever(search_kwargs={"k": 5})

        pipe = pipeline("text2text-generation", model="google/flan-t5-small", max_length=512)
        llm = HuggingFacePipeline(pipeline=pipe)

        prompt_template = PromptTemplate(
            input_variables=["context", "question"],
            template=(
                "You are a medical assistant. Use the following information to answer.\n\n"
                "Context:\n{context}\n\n"
                "Question:\n{question}\n\n"
                "Answer:"
            ),
        )

        _qa_chain = RetrievalQA.from_chain_type(
            llm=llm,
            retriever=retriever,
            return_source_documents=True,
            chain_type_kwargs={"prompt": prompt_template},
        )
        return _qa_chain


def predict_symptoms_rag(symptoms: list[str]) -> dict:
    """
    Returns a UI-friendly dict:
    - prediction: the LLM answer (short)
    - explanation: full answer (same as prediction)
    - sources: titles of retrieved docs
    """
    if not symptoms:
        raise ValueError("Symptoms are required")

    symptoms_text = ", ".join(symptoms)
    query = (
        f"I am experiencing the following symptoms: {symptoms_text}. "
        "What disease might this indicate? Provide a concise answer."
    )

    chain = _get_chain()
    result = chain({"query": query})

    answer = (result.get("result") or "").strip() or "No prediction returned"
    sources = [
        doc.metadata.get("source", "N/A")
        for doc in (result.get("source_documents") or [])
    ]

    return {
        "prediction": answer,
        "confidence": None,
        "explanation": answer,
        "sources": sources,
        "matched_symptoms": symptoms,
        "mock": False,
    }

