import { Socket } from 'socket.io';
import { JWTPayload } from './index';

export interface AuthenticatedSocket extends Socket {
  user?: JWTPayload;
}