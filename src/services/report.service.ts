import { v4 as uuidv4 } from 'uuid';
import pool from '../config/database';
import { Report } from '../types';
import { NotFoundError, AppError } from '../utils/errors';
import { logger } from '../utils/logger';

export class ReportService {
  async createReport(
    chatId: string,
    reportedBy: string,
    reason: string,
    description?: string
  ): Promise<Report> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Check if chat exists
      const chatCheck = await client.query(
        'SELECT id FROM chats WHERE id = $1',
        [chatId]
      );
      
      if (chatCheck.rows.length === 0) {
        throw new NotFoundError('Chat');
      }
      
      // Check if already reported by this user
      const existingReport = await client.query(
        'SELECT id FROM reports WHERE chat_id = $1 AND reported_by = $2 AND status = $3',
        [chatId, reportedBy, 'pending']
      );
      
      if (existingReport.rows.length > 0) {
        throw new AppError(400, 'You have already reported this chat');
      }
      
      // Create report
      const reportId = uuidv4();
      const reportResult = await client.query(`
        INSERT INTO reports (id, chat_id, reported_by, reason, description, status)
        VALUES ($1, $2, $3, $4, $5, 'pending')
        RETURNING *
      `, [reportId, chatId, reportedBy, reason, description]);
      
      // Update chat status
      await client.query(`
        UPDATE chats 
        SET is_reported = true, reported_at = CURRENT_TIMESTAMP 
        WHERE id = $1
      `, [chatId]);
      
      await client.query('COMMIT');
      
      return reportResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Error creating report:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getReports(
    status?: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ reports: Report[]; total: number }> {
    let query = `
      SELECT r.*, u.username as reporter_username, 
             c.type as chat_type
      FROM reports r
      JOIN users u ON r.reported_by = u.id
      JOIN chats c ON r.chat_id = c.id
    `;
    
    const params: any[] = [];
    
    if (status) {
      query += ' WHERE r.status = $1';
      params.push(status);
    }
    
    query += ' ORDER BY r.created_at DESC';
    
    // Get total count
    const countQuery = status 
      ? 'SELECT COUNT(*) FROM reports WHERE status = $1'
      : 'SELECT COUNT(*) FROM reports';
    
    const countResult = await pool.query(countQuery, status ? [status] : []);
    const total = parseInt(countResult.rows[0].count);
    
    // Get paginated results
    const offset = (page - 1) * limit;
    query += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);
    
    const result = await pool.query(query, params);
    
    return {
      reports: result.rows,
      total,
    };
  }

  async updateReportStatus(
    reportId: string,
    status: string,
    assignedTo?: string
  ): Promise<Report> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      let updateQuery = `
        UPDATE reports 
        SET status = $1, updated_at = CURRENT_TIMESTAMP
      `;
      const params: any[] = [status];
      
      if (assignedTo) {
        updateQuery += `, assigned_to = $${params.length + 1}`;
        params.push(assignedTo);
      }
      
      if (status === 'resolved' || status === 'dismissed') {
        updateQuery += `, resolved_at = CURRENT_TIMESTAMP`;
      }
      
      updateQuery += ` WHERE id = $${params.length + 1} RETURNING *`;
      params.push(reportId);
      
      const result = await pool.query(updateQuery, params);
      
      if (result.rows.length === 0) {
        throw new NotFoundError('Report');
      }
      
      // If report is dismissed, update chat status
      if (status === 'dismissed') {
        await client.query(`
          UPDATE chats 
          SET is_reported = false 
          WHERE id = $1
        `, [result.rows[0].chat_id]);
      }
      
      await client.query('COMMIT');
      
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Error updating report status:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getReportDetails(reportId: string): Promise<Report & { chat_messages: any[] }> {
    const reportResult = await pool.query(`
      SELECT r.*, 
             u1.username as reporter_username,
             u2.username as assigned_to_username
      FROM reports r
      JOIN users u1 ON r.reported_by = u1.id
      LEFT JOIN users u2 ON r.assigned_to = u2.id
      WHERE r.id = $1
    `, [reportId]);
    
    if (reportResult.rows.length === 0) {
      throw new NotFoundError('Report');
    }
    
    const report = reportResult.rows[0];
    
    // Get recent messages from the reported chat
    const messagesResult = await pool.query(`
      SELECT m.*, u.username as sender_username
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.chat_id = $1
      ORDER BY m.created_at DESC
      LIMIT 50
    `, [report.chat_id]);
    
    return {
      ...report,
      chat_messages: messagesResult.rows,
    };
  }
}

export const reportService = new ReportService();