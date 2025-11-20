import { z } from 'zod';

export const reportChatSchema = z.object({
  body: z.object({
    reason: z.enum(['spam', 'harassment', 'inappropriate', 'scam', 'other']),
    description: z.string().max(500).optional(),
  }),
  params: z.object({
    chatId: z.string().uuid(),
  }),
});

export const getReportsSchema = z.object({
  query: z.object({
    status: z.enum(['pending', 'reviewing', 'resolved', 'dismissed']).optional(),
    page: z.string().regex(/^\d+$/).transform(Number).default('1'),
    limit: z.string().regex(/^\d+$/).transform(Number).default('20'),
  }),
});

export type ReportChatInput = z.infer<typeof reportChatSchema>;
export type GetReportsInput = z.infer<typeof getReportsSchema>;