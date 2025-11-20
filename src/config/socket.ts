import { Server } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { createAdapter } from '@socket.io/redis-adapter';
import redisClient from './redis';
import { authService } from '../services/auth.service';
import { AuthenticatedSocket } from '../types/socket';
import { logger } from '../utils/logger';

export const initializeSocket = async (httpServer: HTTPServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.SOCKET_CORS_ORIGIN || 'http://localhost:3001',
      credentials: true,
    },
  });

  // Set up Redis adapter for scaling
  const pubClient = redisClient.duplicate();
  const subClient = redisClient.duplicate();
  
  await Promise.all([pubClient.connect(), subClient.connect()]);
  
  io.adapter(createAdapter(pubClient, subClient));

  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('No token provided'));
      }
      
      const user = await authService.verifyToken(token);
      socket.user = user;
      
      next();
    } catch (error) {
      logger.error('Socket authentication failed:', error);
      next(new Error('Authentication failed'));
    }
  });

  return io;
};