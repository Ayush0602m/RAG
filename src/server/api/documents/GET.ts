// List user's documents endpoint
import type { Response } from 'express';
import { db } from '../../db/memory.js';
import { authMiddleware, type AuthRequest } from '../middleware/auth.js';

export const middleware = [authMiddleware];

export default async function handler(req: AuthRequest, res: Response) {
  try {
    const documents = db.getDocumentsByUserId(req.userId!);

    res.json({
      documents: documents.map((doc) => ({
        id: doc.id,
        title: doc.title,
        filename: doc.filename,
        pageCount: doc.pageCount,
        uploadedAt: doc.uploadedAt,
        status: doc.status,
        errorMessage: doc.errorMessage,
      })),
    });
  } catch (error) {
    console.error('List documents error:', error);
    res.status(500).json({
      error: 'Failed to list documents',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
