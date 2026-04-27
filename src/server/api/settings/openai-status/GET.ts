// Check if user has configured OpenAI API key
import type { Response } from 'express';
import { db } from '../../../db/memory.js';
import { authMiddleware, type AuthRequest } from '../../middleware/auth.js';

export const middleware = [authMiddleware];

export default async function handler(req: AuthRequest, res: Response) {
  try {
    const userApiKey = db.getUserApiKey(req.userId!);
    
    res.json({
      configured: !!userApiKey,
    });
  } catch (error) {
    console.error('Check API key status error:', error);
    res.status(500).json({
      error: 'Failed to check API key status',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
