export interface Document {
  pageContent: string;
  metadata: Record<string, unknown>;
}

// In-memory document store
const store: Document[] = [];

export async function addDocumentToStore(text: string, metadata: Record<string, unknown>) {
  const chunkSize = 1000;
  const overlap = 200;
  
  for (let i = 0; i < text.length; i += chunkSize - overlap) {
    const chunk = text.slice(i, i + chunkSize);
    store.push({ pageContent: chunk, metadata });
  }
}

// Simple JS-only keyword overlap search (TF-IDF lite) to avoid native C++ ONNX module crashes on Windows
function tokenize(text: string): string[] {
  return text.toLowerCase().match(/\b\w+\b/g) || [];
}

export async function searchSimilarDocuments(query: string, k: number = 3): Promise<Document[]> {
  if (store.length === 0) return [];
  
  const queryTokens = new Set(tokenize(query));
  
  const results = store.map(doc => {
    const docTokens = tokenize(doc.pageContent);
    let matchCount = 0;
    for (const token of docTokens) {
      if (queryTokens.has(token)) matchCount++;
    }
    // Normalize score by document length to prefer dense matches
    const score = docTokens.length > 0 ? matchCount / Math.sqrt(docTokens.length) : 0;
    return { ...doc, score };
  });
  
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, k);
}

