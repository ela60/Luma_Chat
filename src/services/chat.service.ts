import { v4 as uuidv4 } from 'uuid';
import pool from '../config/database';
import { Chat, Message } from '../types';
import { NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';

export class ChatService {
  async createChat(userId1: string, userId2: string): Promise<Chat> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Check if chat already exists
      const existingChat = await client.query(`
        SELECT c.* FROM chats c
        JOIN chat_participants cp1 ON c.id = cp1.chat_id
        JOIN chat_participants cp2 ON c.id = cp2.chat_id
        WHERE cp1.user_id = $1 AND cp2.user_id = $2
          AND c.type = 'direct'
      `, [userId1, userId2]);
      
      if (existingChat.rows.length > 0) {
        await client.query('COMMIT');
        return existingChat.rows[0];
      }
      
      // Create new chat
      const chatId = uuidv4();
      const chatResult = await client.query(`
        INSERT INTO chats (id, type)
        VALUES ($1, 'direct')
        RETURNING *
      `, [chatId]);
      
      // Add participants
      await client.query(`
        INSERT INTO chat_participants (chat_id, user_id)
        VALUES ($1, $2), ($1, $3)
      `, [chatId, userId1, userId2]);
      
      await client.query('COMMIT');
      
      return chatResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Error creating chat:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getChatMessages(
    chatId: string,
    userId: string,
    page: number = 1,
    limit: number = 50
  ): Promise<{ messages: Message[]; hasMore: boolean }> {
    // Verify user is participant
    const participantCheck = await pool.query(`
      SELECT 1 FROM chat_participants
      WHERE chat_id = $1 AND user_id = $2
    `, [chatId, userId]);
    
    if (participantCheck.rows.length === 0) {
      throw new NotFoundError('Chat');
    }
    
    const offset = (page - 1) * limit;
    
    const messages = await pool.query(`
      SELECT m.*, u.username as sender_username
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.chat_id = $1
      ORDER BY m.created_at DESC
      LIMIT $2 OFFSET $3
    `, [chatId, limit + 1, offset]);
    
    const hasMore = messages.rows.length > limit;
    const result = messages.rows.slice(0, limit);
    
    return {
      messages: result,
      hasMore,
    };
  }

  async verifyParticipant(chatId: string, userId: string): Promise<boolean> {
    const result = await pool.query(`
      SELECT 1 FROM chat_participants
      WHERE chat_id = $1 AND user_id = $2
    `, [chatId, userId]);
    
    return result.rows.length > 0;
  }
}

export const chatService = new ChatService();