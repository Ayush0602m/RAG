// OpenAI embedding service
import OpenAI from 'openai';
import { getSecret } from '#airo/secrets';
import { db } from '../../db/memory.js';

const EMBEDDING_MODEL = 'text-embedding-3-small';

function getOpenAIClient(userId?: string): OpenAI {
  // Try user's API key first, then fall back to global secret
  let apiKey: string | undefined;
  
  if (userId) {
    apiKey = db.getUserApiKey(userId);
  }
  
  if (!apiKey) {
    const secretKey = getSecret('OPENAI_API_KEY');
    apiKey = typeof secretKey === 'string' ? secretKey : undefined;
  }
  
  if (!apiKey) {
    throw new Error('OpenAI API key not configured. Please add your API key in Settings.');
  }
  
  return new OpenAI({ apiKey });
}

/**
 * Generate embedding for a single text
 */
export async function embedText(text: string, userId?: string): Promise<number[]> {
  const client = getOpenAIClient(userId);
  
  try {
    const response = await client.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text,
    });

    return response.data[0].embedding;
  } catch (error) {
    throw new Error(
      `Failed to generate embedding: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Generate embeddings for multiple texts in batch
 */
export async function embedBatch(texts: string[], userId?: string): Promise<number[][]> {
  const client = getOpenAIClient(userId);
  
  try {
    const response = await client.embeddings.create({
      model: EMBEDDING_MODEL,
      input: texts,
    });

    return response.data.map((item) => item.embedding);
  } catch (error) {
    throw new Error(
      `Failed to generate embeddings: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
