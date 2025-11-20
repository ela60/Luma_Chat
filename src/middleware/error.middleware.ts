import { Request, Response } from 'express';
import { AuthenticationError } from '../utils/errors';
import { logger } from '../utils/logger';

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response
): void => {
  logger.error('Error occurred:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip
  });

  if (error instanceof AuthenticationError) {
    res.status(401).json({
      error: 'Authentication failed',
      message: error.message
    });
    return;
  }

  // Handle other specific error types here
  if (error.name === 'ValidationError') {
    res.status(400).json({
      error: 'Validation failed',
      message: error.message
    });
    return;
  }

  if (error.name === 'CastError') {
    res.status(400).json({
      error: 'Invalid ID format',
      message: 'The provided ID is not valid'
    });
    return;
  }

  // Default error response
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
};