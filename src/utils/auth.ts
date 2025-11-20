import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { AuthenticationError, AuthorizationError } from './errors';
import { logger } from './logger';
import { JWTPayload } from '../types';

export interface AuthenticatedRequest<
  P = any,
  ResBody = any,
  ReqBody = any,
  ReqQuery = any
> extends Request<P, ResBody, ReqBody, ReqQuery> {
  user: JWTPayload;
}

export type AuthenticatedHandler = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => Promise<void>;

export const withAuth = (handler: AuthenticatedHandler) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AuthenticationError('No token provided');
      }

      const token = authHeader.substring(7);
      const user = await authService.verifyToken(token);
      
      // Cast req to AuthenticatedRequest and set user
      const authenticatedReq = req as AuthenticatedRequest;
      authenticatedReq.user = user;
      
      // Call the original handler with the authenticated request
      await handler(authenticatedReq, res, next);
    } catch (error) {
      logger.error('Authentication failed:', error);
      next(new AuthenticationError());
    }
  };
};

export const withRole = (allowedRoles: string[]) => (handler: AuthenticatedHandler) => {
  return withAuth(async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!allowedRoles.includes(req.user.role)) {
        throw new AuthorizationError('Insufficient permissions');
      }
      await handler(req, res, next);
    } catch (error) {
      logger.error('Authorization failed:', error);
      next(error);
    }
  });
};

export const withModerator = withRole(['moderator', 'admin']); 