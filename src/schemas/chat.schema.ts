import { z } from 'zod';

export const startChatSchema = z.object({
  body: z.object({
    initialMessage: z.string().min(1).max(1000).optional(),
  }),
  params: z.object({
    userId: z.string().uuid(),
  }),
});

export const getChatMessagesSchema = z.object({
  params: z.object({
    chatId: z.string().uuid(),
  }),
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).default('1'),
    limit: z.string().regex(/^\d+$/).transform(Number).default('50'),
  }),
});

export type StartChatInput = z.infer<typeof startChatSchema>;
export type GetChatMessagesInput = z.infer<typeof getChatMessagesSchema>;