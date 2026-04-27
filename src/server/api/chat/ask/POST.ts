// Ask question endpoint
import type { Response } from 'express';
import { randomUUID } from 'crypto';
import { db } from '../../../db/memory.js';
import { answerQuestion } from '../../../services/rag/pipeline.js';
import { authMiddleware, type AuthRequest } from '../../middleware/auth.js';

export const middleware = [authMiddleware];

export default async function handler(req: AuthRequest, res: Response) {
  try {
    const { question, documentIds } = req.body;

    if (!question || typeof question !== 'string') {
      res.status(400).json({ error: 'Question is required' });
      return;
    }

    // Get answer using RAG
    const result = await answerQuestion(question, req.userId!, documentIds);

    // Save to chat history
    const userMessage = {
      id: randomUUID(),
      userId: req.userId!,
      role: 'user' as const,
      content: question,
      timestamp: new Date(),
    };

    const assistantMessage = {
      id: randomUUID(),
      userId: req.userId!,
      role: 'assistant' as const,
      content: result.answer,
      sources: result.sources,
      timestamp: new Date(),
    };

    db.addChatMessage(req.userId!, userMessage);
    db.addChatMessage(req.userId!, assistantMessage);

    res.json({
      answer: result.answer,
      sources: result.sources,
      tokensUsed: result.tokensUsed,
    });
  } catch (error) {
    console.error('Ask question error:', error);
    res.status(500).json({
      error: 'Failed to answer question',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
