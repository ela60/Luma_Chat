import { z } from 'zod';

export const sendMessageSchema = z.object({
  body: z.object({
    content: z.string().min(1).max(1000),
    type: z.enum(['text']).default('text'),
  }),
  params: z.object({
    chatId: z.string().uuid(),
  }),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;