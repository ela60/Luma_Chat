import { Response, NextFunction } from 'express';
import { chatService } from '../services/chat.service';
import { messageService } from '../services/message.service';
import { logger } from '../utils/logger';
import { AuthenticatedRequest, withAuth } from '../utils/auth';

export class ChatController {
  startChat = withAuth(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { userId } = req.params;
      const { initialMessage } = req.body;
      const senderId = req.user.userId;
      
      const chat = await chatService.createChat(senderId, userId);
      
      if (initialMessage) {
        await messageService.createMessage(chat.id, senderId, initialMessage);
      }
      
      res.status(201).json({
        chatId: chat.id,
        createdAt: chat.createdAt,
      });
    } catch (error) {
      logger.error('Error starting chat:', error);
      next(error);
    }
  });

  getChatMessages = withAuth(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { chatId } = req.params;
      const { page, limit } = req.query;
      const userId = req.user.userId;
      
      const result = await chatService.getChatMessages(
        chatId, 
        userId, 
        page ? Number(page) : undefined, 
        limit ? Number(limit) : undefined
      );
      
      res.json({
        messages: result.messages,
        pagination: {
          page,
          limit,
          hasMore: result.hasMore,
        },
      });
    } catch (error) {
      logger.error('Error getting messages:', error);
      next(error);
    }
  });

  sendMessage = withAuth(async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { chatId } = req.params;
      const { content, type } = req.body;
      const senderId = req.user.userId;
      
      // Verify user is participant
      const isParticipant = await chatService.verifyParticipant(chatId, senderId);
      if (!isParticipant) {
        res.status(403).json({ error: 'Not a participant of this chat' });
        return;
      }
      
      const message = await messageService.createMessage(chatId, senderId, content, type);
      
      res.status(201).json({ message });
    } catch (error) {
      logger.error('Error sending message:', error);
      next(error);
    }
  });
}

export const chatController = new ChatController();