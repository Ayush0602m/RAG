// In-memory database for users, documents, and vectors
import type { Vector } from '../services/vectorstore/memory.js';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

export interface Document {
  id: string;
  userId: string;
  title: string;
  filename: string;
  pageCount: number;
  uploadedAt: Date;
  status: 'processing' | 'ready' | 'error';
  errorMessage?: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{ documentId: string; chunkIndex: number; text: string }>;
  timestamp: Date;
}

class MemoryDatabase {
  private users: Map<string, User> = new Map();
  private documents: Map<string, Document> = new Map();
  private vectors: Map<string, Vector> = new Map();
  private chatHistory: Map<string, ChatMessage[]> = new Map();
  private userApiKeys: Map<string, string> = new Map(); // userId -> apiKey

  // User operations
  createUser(user: User): void {
    this.users.set(user.id, user);
  }

  getUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  getUserByEmail(email: string): User | undefined {
    return Array.from(this.users.values()).find((u) => u.email === email);
  }

  // Document operations
  createDocument(doc: Document): void {
    this.documents.set(doc.id, doc);
  }

  getDocument(id: string): Document | undefined {
    return this.documents.get(id);
  }

  getDocumentsByUserId(userId: string): Document[] {
    return Array.from(this.documents.values())
      .filter((d) => d.userId === userId)
      .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
  }

  updateDocument(id: string, updates: Partial<Document>): void {
    const doc = this.documents.get(id);
    if (doc) {
      this.documents.set(id, { ...doc, ...updates });
    }
  }

  deleteDocument(id: string): void {
    this.documents.delete(id);
    // Also delete associated vectors
    Array.from(this.vectors.entries()).forEach(([vectorId, vector]) => {
      if (vector.documentId === id) {
        this.vectors.delete(vectorId);
      }
    });
  }

  // Vector operations
  addVector(vector: Vector): void {
    this.vectors.set(vector.id, vector);
  }

  getVectorsByUserId(userId: string): Vector[] {
    return Array.from(this.vectors.values()).filter((v) => v.userId === userId);
  }

  getVectorsByDocumentId(documentId: string): Vector[] {
    return Array.from(this.vectors.values()).filter((v) => v.documentId === documentId);
  }

  deleteVectorsByDocumentId(documentId: string): void {
    Array.from(this.vectors.entries()).forEach(([vectorId, vector]) => {
      if (vector.documentId === documentId) {
        this.vectors.delete(vectorId);
      }
    });
  }

  // Chat history operations
  addChatMessage(userId: string, message: ChatMessage): void {
    const history = this.chatHistory.get(userId) || [];
    history.push(message);
    this.chatHistory.set(userId, history);
  }

  getChatHistory(userId: string, limit: number = 50): ChatMessage[] {
    const history = this.chatHistory.get(userId) || [];
    return history.slice(-limit);
  }

  clearChatHistory(userId: string): void {
    this.chatHistory.delete(userId);
  }

  // User API key operations
  setUserApiKey(userId: string, apiKey: string): void {
    this.userApiKeys.set(userId, apiKey);
  }

  getUserApiKey(userId: string): string | undefined {
    return this.userApiKeys.get(userId);
  }

  deleteUserApiKey(userId: string): void {
    this.userApiKeys.delete(userId);
  }
}

// Singleton instance
export const db = new MemoryDatabase();
