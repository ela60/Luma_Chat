import { v4 as uuidv4 } from 'uuid';
import pool from '../config/database';
import { Message } from '../types';
import { NotFoundError } from '../utils/errors';

export class MessageService {
  async createMessage(
    chatId: string,
    senderId: string,
    content: string,
    type: 'text' | 'system' | 'moderator' = 'text'
  ): Promise<Message> {
    const result = await pool.query(`
      INSERT INTO messages (id, chat_id, sender_id, content, type)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [uuidv4(), chatId, senderId, content, type]);
    
    return result.rows[0];
  }

  async getMessage(messageId: string): Promise<Message> {
    const result = await pool.query(`
      SELECT * FROM messages WHERE id = $1
    `, [messageId]);
    
    if (result.rows.length === 0) {
      throw new NotFoundError('Message');
    }
    
    return result.rows[0];
  }
}

export const messageService = new MessageService();