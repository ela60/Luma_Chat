import { Router } from 'express';
import { chatController } from '../controllers/chat.controller';
// import { authMiddleware } from '../middleware/auth.middleware';
import { withValidation } from '../utils/validation';
import {
  startChatSchema,
  getChatMessagesSchema,
} from '../schemas/chat.schema';
import { sendMessageSchema } from '../schemas/message.schema';

const router = Router();

// All routes require authentication
// router.use(authMiddleware);

// Start new chat
router.post(
  '/start/:userId',
  withValidation(startChatSchema),
  chatController.startChat.bind(chatController)
);

// Get chat messages
router.get(
  '/:chatId/messages',
  withValidation(getChatMessagesSchema),
  chatController.getChatMessages.bind(chatController)
);

// Send message
router.post(
  '/:chatId/message',
  withValidation(sendMessageSchema),
  chatController.sendMessage.bind(chatController)
);

export default router;