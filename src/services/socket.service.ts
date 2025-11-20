import { Server } from 'socket.io';
import { AuthenticatedSocket } from '../types/socket';
import { chatService } from './chat.service';
import { messageService } from './message.service';
import { logger } from '../utils/logger';

export class SocketService {
  private io: Server;

  constructor(io: Server) {
    this.io = io;
    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      logger.info(`User ${socket.user?.userId} connected`);
      
      socket.on('join-room', async (data) => {
        await this.handleJoinRoom(socket, data);
      });
      
      socket.on('send-message', async (data) => {
        await this.handleSendMessage(socket, data);
      });
      
      socket.on('report-chat', async (data) => {
        await this.handleReportChat(socket, data);
      });
      
      socket.on('moderator-join', async (data) => {
        await this.handleModeratorJoin(socket, data);
      });
      
      socket.on('disconnect', () => {
        logger.info(`User ${socket.user?.userId} disconnected`);
      });
    });
  }

  private async handleJoinRoom(socket: AuthenticatedSocket, data: { chatId: string }) {
    try {
      const { chatId } = data;
      const userId = socket.user!.userId;
      
      // Verify user is participant
      const isParticipant = await chatService.verifyParticipant(chatId, userId);
      
      if (isParticipant) {
        socket.join(chatId);
        socket.emit('joined-room', { chatId });
        logger.info(`User ${userId} joined room ${chatId}`);
      } else {
        socket.emit('error', { message: 'Unauthorized to join this chat' });
      }
    } catch (error) {
      logger.error('Error joining room:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  }

  private async handleSendMessage(
    socket: AuthenticatedSocket,
    data: { chatId: string; content: string; type?: 'text' }
  ) {
    try {
      const { chatId, content, type = 'text' } = data;
      const senderId = socket.user!.userId;
      
      // Create message
      const message = await messageService.createMessage(chatId, senderId, content, type);
      
      // Emit to all users in the room
      this.io.to(chatId).emit('receive-message', {
        id: message.id,
        senderId: message.senderId,
        content: message.content,
        type: message.type,
        createdAt: message.createdAt,
      });
    } catch (error) {
      logger.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  }

  private async handleReportChat(
    socket: AuthenticatedSocket,
    data: { chatId: string; reason: string; description?: string }
  ) {
    try {
      // Implementation for reporting chat
      logger.info(`Chat ${data.chatId} reported by ${socket.user?.userId}`);
      
      // Notify moderators
      this.io.to('moderators').emit('new-report', {
        chatId: data.chatId,
        reportedBy: socket.user?.userId,
        reason: data.reason,
      });
    } catch (error) {
      logger.error('Error reporting chat:', error);
      socket.emit('error', { message: 'Failed to report chat' });
    }
  }

  private async handleModeratorJoin(
    socket: AuthenticatedSocket,
    data: { chatId: string }
  ) {
    try {
      if (socket.user?.role !== 'moderator' && socket.user?.role !== 'admin') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }
      
      socket.join(data.chatId);
      socket.join('moderators');
      
      // Notify chat participants
      socket.to(data.chatId).emit('moderator-joined', {
        moderator: socket.user.username,
      });
    } catch (error) {
      logger.error('Error in moderator join:', error);
      socket.emit('error', { message: 'Failed to join as moderator' });
    }
  }
}