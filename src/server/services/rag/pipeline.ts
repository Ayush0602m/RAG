// RAG pipeline orchestration
import OpenAI from 'openai';
import { getSecret } from '#airo/secrets';
import { db } from '../../db/memory.js';
import { chunkText } from './chunker.js';
import { embedBatch, embedText } from '../embeddings/openai.js';
import { addVectors, search } from '../vectorstore/memory.js';
import { randomUUID } from 'crypto';

export interface Answer {
  answer: string;
  sources: Array<{ documentId: string; chunkIndex: number; text: string }>;
  tokensUsed?: number;
}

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
 * Process a document: chunk text, generate embeddings, and store vectors
 */
export async function processDocument(
  documentId: string,
  userId: string,
  text: string
): Promise<void> {
  try {
    // Update document status to processing
    db.updateDocument(documentId, { status: 'processing' });

    // Chunk the text
    const chunks = chunkText(text, 1000, 200);

    if (chunks.length === 0) {
      throw new Error('No text content found in document');
    }

    // Generate embeddings for all chunks (pass userId)
    const chunkTexts = chunks.map((c) => c.text);
    const embeddings = await embedBatch(chunkTexts, userId);

    // Create vectors
    const vectors = chunks.map((chunk, index) => ({
      id: randomUUID(),
      documentId,
      userId,
      embedding: embeddings[index],
      text: chunk.text,
      chunkIndex: chunk.index,
    }));

    // Store vectors
    await addVectors(vectors);

    // Update document status to ready
    db.updateDocument(documentId, { status: 'ready' });
  } catch (error) {
    // Update document status to error
    db.updateDocument(documentId, {
      status: 'error',
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

/**
 * Answer a question using RAG
 */
export async function answerQuestion(
  question: string,
  userId: string,
  documentIds?: string[]
): Promise<Answer> {
  try {
    // Generate embedding for the question (pass userId)
    const questionEmbedding = await embedText(question, userId);

    // Search for relevant chunks
    const relevantVectors = await search(
      questionEmbedding,
      userId,
      5,
      documentIds
    );

    if (relevantVectors.length === 0) {
      return {
        answer:
          "I couldn't find any relevant information in your documents to answer this question. Please make sure you've uploaded documents related to your query.",
        sources: [],
      };
    }

    // Build context from retrieved chunks
    const context = relevantVectors
      .map((v, idx) => `[Source ${idx + 1}]\n${v.text}`)
      .join('\n\n');

    // Generate answer using GPT-4 (pass userId)
    const client = getOpenAIClient(userId);
    const completion = await client.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: `You are a helpful study assistant for college students. Answer questions based on the provided context from their uploaded documents. 
          
Guidelines:
- Provide clear, accurate answers based on the context
- If the context doesn't contain enough information, say so
- Cite sources by referring to [Source N] when relevant
- Be concise but thorough
- Use student-friendly language`,
        },
        {
          role: 'user',
          content: `Context from documents:\n\n${context}\n\nQuestion: ${question}`,
        },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    const answer = completion.choices[0].message.content || 'No answer generated';

    // Prepare sources
    const sources = relevantVectors.map((v) => ({
      documentId: v.documentId,
      chunkIndex: v.chunkIndex,
      text: v.text.slice(0, 200) + (v.text.length > 200 ? '...' : ''),
    }));

    return {
      answer,
      sources,
      tokensUsed: completion.usage?.total_tokens,
    };
  } catch (error) {
    throw new Error(
      `Failed to answer question: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
