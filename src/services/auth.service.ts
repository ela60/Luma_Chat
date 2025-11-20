import axios from 'axios';
import { AuthenticationError } from '../utils/errors';
import { logger } from '../utils/logger';
import { JWTPayload } from '../types';

export class AuthService {
  private authServiceUrl: string;

  constructor() {
    this.authServiceUrl = process.env.AUTH_SERVICE_URL || 'https://lumaapi.onrender.com/api/v1';
  }

  async verifyToken(token: string): Promise<JWTPayload> {
    try {
      const response = await axios.post(
        `${this.authServiceUrl}/users/jwt/verify/`,
        { access:token },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.user as JWTPayload;
    } catch (error) {
      logger.error('Token verification failed:', error);
      throw new AuthenticationError('Invalid token');
    }
  }

  async refreshToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const response = await axios.post(
        `${this.authServiceUrl}/users/jwt/refresh/`,
        { refresh: refreshToken },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        accessToken: response.data.access_token,
        refreshToken: response.data.refresh_token,
      };
    } catch (error) {
      logger.error('Token refresh failed:', error);
      throw new AuthenticationError('Token refresh failed');
    }
  }
}

export const authService = new AuthService();