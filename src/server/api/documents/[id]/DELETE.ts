// Delete document endpoint
import type { Response } from 'express';
import { db } from '../../../db/memory.js';
import { deleteByDocument } from '../../../services/vectorstore/memory.js';
import { authMiddleware, type AuthRequest } from '../../middleware/auth.js';

export const middleware = [authMiddleware];

export default async function handler(req: AuthRequest, res: Response) {
  try {
    const documentId = req.params.id;

    // Get document
    const document = db.getDocument(documentId);

    if (!document) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    // Check ownership
    if (document.userId !== req.userId) {
      res.status(403).json({ error: 'Not authorized to delete this document' });
      return;
    }

    // Delete vectors
    await deleteByDocument(documentId);

    // Delete document
    db.deleteDocument(documentId);

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({
      error: 'Failed to delete document',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
