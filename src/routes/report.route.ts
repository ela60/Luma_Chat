import { Router } from 'express';
import { reportController } from '../controllers/report.controller';
// import { authMiddleware } from '../middleware/auth.middleware';
// import { moderatorMiddleware } from '../middleware/moderator.middleware';
import { withValidation } from '../utils/validation';
import { reportChatSchema, getReportsSchema } from '../schemas/report.schema';
import { z } from 'zod';

const router = Router();

// All routes require authentication
// router.use(authMiddleware);

// Report a chat
router.post(
  '/chat/:chatId/report',
  withValidation(reportChatSchema),
  reportController.reportChat.bind(reportController)
);

// Moderator-only routes
// router.use(moderatorMiddleware);

// Get all reports
router.get(
  '/',
  withValidation(getReportsSchema),
  reportController.getReports.bind(reportController)
);

// Get report details
router.get(
  '/:reportId',
  reportController.getReportDetails.bind(reportController)
);

// Update report status
router.patch(
  '/:reportId/status',
  withValidation(
    z.object({
      body: z.object({
        status: z.enum(['reviewing', 'resolved', 'dismissed']),
        assignedTo: z.string().uuid().optional(),
      }),
    })
  ),
  reportController.updateReportStatus.bind(reportController)
);

export default router;