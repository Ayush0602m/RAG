// Remove user's OpenAI API key
import type { Response } from 'express';
import { db } from '../../../db/memory.js';
import { authMiddleware, type AuthRequest } from '../../middleware/auth.js';

export const middleware = [authMiddleware];

export default async function handler(req: AuthRequest, res: Response) {
  try {
    db.deleteUserApiKey(req.userId!);

    res.json({
      message: 'API key removed successfully',
    });
  } catch (error) {
    console.error('Remove API key error:', error);
    res.status(500).json({
      error: 'Failed to remove API key',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
