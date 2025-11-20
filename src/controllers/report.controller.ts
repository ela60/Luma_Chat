import { Response, NextFunction } from 'express';
import { reportService } from '../services/report.service';
import { ReportChatInput, GetReportsInput } from '../schemas/report.schema';
import { logger } from '../utils/logger';
import { AuthenticatedRequest, withAuth, withModerator } from '../utils/auth';

export class ReportController {
  reportChat = withAuth(async (
    req: AuthenticatedRequest<ReportChatInput['params'], {}, ReportChatInput['body']>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { chatId } = req.params;
      const { reason, description } = req.body;
      const reportedBy = req.user.userId;
      
      const report = await reportService.createReport(
        chatId,
        reportedBy,
        reason,
        description
      );
      
      res.status(201).json({
        report: {
          id: report.id,
          chatId: report.chatId,
          reason: report.reason,
          status: report.status,
          createdAt: report.createdAt,
        },
      });
    } catch (error) {
      logger.error('Error reporting chat:', error);
      next(error);
    }
  });

  getReports = withModerator(async (
    req: AuthenticatedRequest<{}, {}, {}, GetReportsInput['query']>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { status, page, limit } = req.query;
      
      const result = await reportService.getReports(status, page, limit);
      
      res.json({
        reports: result.reports,
        pagination: {
          page,
          limit,
          total: result.total,
          hasMore: page * limit < result.total,
        },
      });
    } catch (error) {
      logger.error('Error getting reports:', error);
      next(error);
    }
  });

  getReportDetails = withModerator(async (
    req: AuthenticatedRequest<{ reportId: string }>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { reportId } = req.params;
      
      const report = await reportService.getReportDetails(reportId);
      
      res.json({ report });
    } catch (error) {
      logger.error('Error getting report details:', error);
      next(error);
    }
  });

  updateReportStatus = withModerator(async (
    req: AuthenticatedRequest<{ reportId: string }, {}, { status: string; assignedTo?: string }>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { reportId } = req.params;
      const { status, assignedTo } = req.body;
      const currentUserId = req.user.userId;
      
      const report = await reportService.updateReportStatus(
        reportId,
        status,
        assignedTo || currentUserId
      );
      
      res.json({ report });
    } catch (error) {
      logger.error('Error updating report status:', error);
      next(error);
    }
  });
}

export const reportController = new ReportController();