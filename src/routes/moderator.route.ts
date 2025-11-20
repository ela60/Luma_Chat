import { Router } from 'express';
import { moderatorController } from '../controllers/moderator.controller';
// import { authMiddleware } from '../middleware/auth.middleware';
// import { moderatorMiddleware } from '../middleware/moderator.middleware';
import { withValidation } from '../utils/validation';
import { z } from 'zod';

const router = Router();

// All routes require authentication and moderator role
// router.use(authMiddleware);
// router.use(moderatorMiddleware);

// View reported chat
router.get(
  '/chat/:chatId',
  moderatorController.viewReportedChat.bind(moderatorController)
);

// Send moderator message
router.post(
  '/chat/:chatId/message',
  withValidation(
    z.object({
      params: z.object({
        chatId: z.string().uuid(),
      }),
      body: z.object({
        content: z.string().min(1).max(1000),
        type: z.literal('moderator').default('moderator'),
      }),
    })
  ),
  moderatorController.sendModeratorMessage.bind(moderatorController)
);

// Close moderated chat
router.post(
  '/chat/:chatId/close',
  withValidation(
    z.object({
      params: z.object({
        chatId: z.string().uuid(),
      }),
      body: z.object({
        resolution: z.string().min(1).max(500),
      }),
    })
  ),
  moderatorController.closeModeratedChat.bind(moderatorController)
);

export default router;