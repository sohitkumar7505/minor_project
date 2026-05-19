from langchain_community.vectorstores import FAISS

def create_vector_store(chunks, embedding_model):
    return FAISS.from_texts(chunks, embedding_model)


def query_vector_store(vector_db, query, k=5):
    return vector_db.similarity_search(query, k=k)