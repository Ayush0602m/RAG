// Save user's OpenAI API key
import type { Response } from 'express';
import { db } from '../../../db/memory.js';
import { authMiddleware, type AuthRequest } from '../../middleware/auth.js';

export const middleware = [authMiddleware];

export default async function handler(req: AuthRequest, res: Response) {
  try {
    const { apiKey } = req.body;

    if (!apiKey || typeof apiKey !== 'string') {
      res.status(400).json({ error: 'API key is required' });
      return;
    }

    if (!apiKey.startsWith('sk-')) {
      res.status(400).json({ error: 'Invalid API key format' });
      return;
    }

    // Store the API key for this user
    db.setUserApiKey(req.userId!, apiKey);

    res.json({
      message: 'API key saved successfully',
    });
  } catch (error) {
    console.error('Save API key error:', error);
    res.status(500).json({
      error: 'Failed to save API key',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
