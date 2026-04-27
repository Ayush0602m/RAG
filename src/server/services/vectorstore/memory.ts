// In-memory vector store with cosine similarity search
import { db } from '../../db/memory.js';

export interface Vector {
  id: string;
  documentId: string;
  userId: string;
  embedding: number[];
  text: string;
  chunkIndex: number;
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have the same length');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (normA * normB);
}

/**
 * Add vectors to the store
 */
export async function addVectors(vectors: Vector[]): Promise<void> {
  vectors.forEach((vector) => {
    db.addVector(vector);
  });
}

/**
 * Search for similar vectors using cosine similarity
 */
export async function search(
  queryEmbedding: number[],
  userId: string,
  topK: number = 5,
  documentIds?: string[]
): Promise<Vector[]> {
  // Get all vectors for the user
  let vectors = db.getVectorsByUserId(userId);

  // Filter by document IDs if provided
  if (documentIds && documentIds.length > 0) {
    vectors = vectors.filter((v) => documentIds.includes(v.documentId));
  }

  // Calculate similarity scores
  const scoredVectors = vectors.map((vector) => ({
    vector,
    score: cosineSimilarity(queryEmbedding, vector.embedding),
  }));

  // Sort by score (highest first) and take top K
  scoredVectors.sort((a, b) => b.score - a.score);

  return scoredVectors.slice(0, topK).map((sv) => sv.vector);
}

/**
 * Delete all vectors for a document
 */
export async function deleteByDocument(documentId: string): Promise<void> {
  db.deleteVectorsByDocumentId(documentId);
}
