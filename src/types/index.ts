export interface User {
  id: string;
  username: string;
  email: string;
  role: 'user' | 'moderator' | 'admin';
}

export interface Chat {
  id: string;
  type: 'direct' | 'moderated';
  isReported: boolean;
  reportedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  type: 'text' | 'system' | 'moderator';
  isEdited: boolean;
  editedAt?: Date;
  createdAt: Date;
}

export interface Report {
  id: string;
  chatId: string;
  reportedBy: string;
  reason: 'spam' | 'harassment' | 'inappropriate' | 'scam' | 'other';
  description?: string;
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
  assignedTo?: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface JWTPayload {
  userId: string;
  username: string;
  email: string;
  role: string;
  exp: number;
  iat: number;
}