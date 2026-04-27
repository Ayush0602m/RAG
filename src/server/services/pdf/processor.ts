// PDF text extraction service
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

export interface PDFExtractionResult {
  text: string;
  pageCount: number;
}

export async function extractText(buffer: Buffer): Promise<PDFExtractionResult> {
  try {
    const data = await pdfParse(buffer);
    
    return {
      text: data.text,
      pageCount: data.numpages,
    };
  } catch (error) {
    throw new Error(`Failed to extract text from PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

