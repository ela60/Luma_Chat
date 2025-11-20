import { v4 as uuidv4 } from 'uuid';
import pool from '../config/database';
import { AuthorizationError, NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';

export class ModeratorService {
  async joinReportedChat(chatId: string, moderatorId: string): Promise<void> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Verify chat is reported
      const chatCheck = await client.query(
        'SELECT is_reported FROM chats WHERE id = $1',
        [chatId]
      );
      
      if (chatCheck.rows.length === 0) {
        throw new NotFoundError('Chat');
      }
      
      if (!chatCheck.rows[0].is_reported) {
        throw new AuthorizationError('Chat is not reported');
      }
      
      // Check if moderator is already in the chat
      const participantCheck = await client.query(
        'SELECT id FROM chat_participants WHERE chat_id = $1 AND user_id = $2',
        [chatId, moderatorId]
      );
      
      if (participantCheck.rows.length === 0) {
        // Add moderator to chat
        await client.query(`
          INSERT INTO chat_participants (chat_id, user_id, role)
          VALUES ($1, $2, 'moderator')
        `, [chatId, moderatorId]);
      } else {
        // Update role to moderator
        await client.query(`
          UPDATE chat_participants 
          SET role = 'moderator' 
          WHERE chat_id = $1 AND user_id = $2
        `, [chatId, moderatorId]);
      }
      
      // Update chat type
      await client.query(`
        UPDATE chats 
        SET type = 'moderated' 
        WHERE id = $1
      `, [chatId]);
      
      // Add system message
      await client.query(`
        INSERT INTO messages (id, chat_id, sender_id, content, type)
        VALUES ($1, $2, $3, $4, 'system')
      `, [
        uuidv4(),
        chatId,
        moderatorId,
        'A moderator has joined this chat',
      ]);
      
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Error joining reported chat:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getReportedChatDetails(chatId: string): Promise<any> {
    // Get chat details
    const chatResult = await pool.query(`
      SELECT c.*, 
             r.id as report_id,
             r.reason as report_reason,
             r.description as report_description,
             r.status as report_status,
             u.username as reported_by_username
      FROM chats c
      LEFT JOIN reports r ON c.id = r.chat_id
      LEFT JOIN users u ON r.reported_by = u.id
      WHERE c.id = $1 AND c.is_reported = true
    `, [chatId]);
    
    if (chatResult.rows.length === 0) {
      throw new NotFoundError('Reported chat');
    }
    
    // Get participants
    const participantsResult = await pool.query(`
      SELECT cp.*, u.username, u.email
      FROM chat_participants cp
      JOIN users u ON cp.user_id = u.id
      WHERE cp.chat_id = $1
    `, [chatId]);
    
    // Get recent messages
    const messagesResult = await pool.query(`
      SELECT m.*, u.username as sender_username
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.chat_id = $1
      ORDER BY m.created_at DESC
      LIMIT 100
    `, [chatId]);
    
    return {
      chat: chatResult.rows[0],
      participants: participantsResult.rows,
      messages: messagesResult.rows.reverse(),
    };
  }

  async sendModeratorMessage(
    chatId: string,
    moderatorId: string,
    content: string
  ): Promise<any> {
    // Verify moderator is participant
    const participantCheck = await pool.query(`
      SELECT role FROM chat_participants
      WHERE chat_id = $1 AND user_id = $2
    `, [chatId, moderatorId]);
    
    if (participantCheck.rows.length === 0 || participantCheck.rows[0].role !== 'moderator') {
      throw new AuthorizationError('Not a moderator of this chat');
    }
    
    // Create message
    const messageResult = await pool.query(`
      INSERT INTO messages (id, chat_id, sender_id, content, type)
      VALUES ($1, $2, $3, $4, 'moderator')
      RETURNING *
    `, [uuidv4(), chatId, moderatorId, content]);
    
    return messageResult.rows[0];
  }

  async closeModeratedChat(
    chatId: string,
    moderatorId: string,
    resolution: string
  ): Promise<void> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Update chat status
      await client.query(`
        UPDATE chats 
        SET is_reported = false, type = 'direct' 
        WHERE id = $1
      `, [chatId]);
      
      // Update report status
      await client.query(`
        UPDATE reports 
        SET status = 'resolved', 
            resolved_at = CURRENT_TIMESTAMP,
            assigned_to = $1
        WHERE chat_id = $2 AND status != 'resolved'
      `, [moderatorId, chatId]);
      
      // Add closing message
      await client.query(`
        INSERT INTO messages (id, chat_id, sender_id, content, type)
        VALUES ($1, $2, $3, $4, 'system')
      `, [
        uuidv4(),
        chatId,
        moderatorId,
        `Chat moderation closed. Resolution: ${resolution}`,
      ]);
      
      // Remove moderator from chat
      await client.query(`
        UPDATE chat_participants 
        SET left_at = CURRENT_TIMESTAMP 
        WHERE chat_id = $1 AND user_id = $2 AND role = 'moderator'
      `, [chatId, moderatorId]);
      
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Error closing moderated chat:', error);
      throw error;
    } finally {
      client.release();
    }
  }
}

export const moderatorService = new ModeratorService();