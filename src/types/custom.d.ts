import { Request } from 'express';
import { JWTPayload } from './index';

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

// This export is needed to make this file a module
export {}; 