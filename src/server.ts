import 'dotenv/config';
import { createServer } from 'http';
import app from './app';
import { initializeSocket } from './config/socket';
import { connectRedis } from './config/redis';
import { SocketService } from './services/socket.service';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Connect to Redis
    await connectRedis();
    logger.info('Redis connected');
    
    // Create HTTP server
    const httpServer = createServer(app);
    
    // Initialize Socket.IO
    const io = await initializeSocket(httpServer);
    new SocketService(io);
    logger.info('Socket.IO initialized');
    
    // Start server
    httpServer.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();