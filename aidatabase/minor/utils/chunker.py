from langchain_text_splitters import RecursiveCharacterTextSplitter


_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200,
    separators=["\n\nclass ", "\n\ndef ", "\n\n", "\n", " ", ""],
)


def chunk_text(text: str) -> list[str]:
    """Split text into overlapping chunks that respect code boundaries."""
    if not text or not text.strip():
        return []
    return _splitter.split_text(text)