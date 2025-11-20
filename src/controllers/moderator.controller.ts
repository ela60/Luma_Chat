import { Response, NextFunction } from 'express';
import { moderatorService } from '../services/moderator.service';
import { logger } from '../utils/logger';
import { AuthenticatedRequest, withAuth } from '../utils/auth';

export class ModeratorController {
  viewReportedChat = withAuth(async (
    req: AuthenticatedRequest<{ chatId: string }>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { chatId } = req.params;
      const moderatorId = req.user.userId;
      
      // Join the chat as moderator
      await moderatorService.joinReportedChat(chatId, moderatorId);
      
      // Get chat details
      const chatDetails = await moderatorService.getReportedChatDetails(chatId);
      
      res.json({
        chat: chatDetails.chat,
        participants: chatDetails.participants,
        messages: chatDetails.messages,
      });
    } catch (error) {
      logger.error('Error viewing reported chat:', error);
      next(error);
    }
  });

  sendModeratorMessage = withAuth(async (
    req: AuthenticatedRequest<{ chatId: string }, {}, { content: string; type?: string }>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { chatId } = req.params;
      const { content } = req.body;
      const moderatorId = req.user.userId;
      
      const message = await moderatorService.sendModeratorMessage(
        chatId,
        moderatorId,
        content
      );
      
      res.status(201).json({
        message: {
          id: message.id,
          sender: {
            id: moderatorId,
            username: req.user.username,
            role: 'moderator',
          },
          content: message.content,
          type: message.type,
          createdAt: message.created_at,
        },
      });
    } catch (error) {
      logger.error('Error sending moderator message:', error);
      next(error);
    }
  });

  closeModeratedChat = withAuth(async (
    req: AuthenticatedRequest<{ chatId: string }, {}, { resolution: string }>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { chatId } = req.params;
      const { resolution } = req.body;
      const moderatorId = req.user.userId;
      
      await moderatorService.closeModeratedChat(chatId, moderatorId, resolution);
      
      res.json({
        message: 'Chat moderation closed successfully',
      });
    } catch (error) {
      logger.error('Error closing moderated chat:', error);
      next(error);
    }
  });
}

export const moderatorController = new ModeratorController();