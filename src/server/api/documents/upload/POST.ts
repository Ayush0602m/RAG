// Document upload endpoint
import type { Response } from 'express';
import { randomUUID } from 'crypto';
import multer from 'multer';
import { db } from '../../../db/memory.js';
import { extractText } from '../../../services/pdf/processor.js';
import { processDocument } from '../../../services/rag/pipeline.js';
import { authMiddleware, type AuthRequest } from '../../middleware/auth.js';

// Configure multer for file upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

export const middleware = [authMiddleware, upload.single('file')];

export default async function handler(req: AuthRequest, res: Response) {
  try {
    const file = req.file;

    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    // Extract text from PDF
    const { text, pageCount } = await extractText(file.buffer);

    // Create document record
    const documentId = randomUUID();
    const document = {
      id: documentId,
      userId: req.userId!,
      title: file.originalname.replace('.pdf', ''),
      filename: file.originalname,
      pageCount,
      uploadedAt: new Date(),
      status: 'processing' as const,
    };

    db.createDocument(document);

    // Process document asynchronously (don't wait)
    processDocument(documentId, req.userId!, text).catch((error) => {
      console.error('Document processing error:', error);
    });

    res.status(201).json({
      document: {
        id: document.id,
        title: document.title,
        filename: document.filename,
        pageCount: document.pageCount,
        uploadedAt: document.uploadedAt,
        status: document.status,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      error: 'Upload failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
