# Luma Chat Authentication Service

A TypeScript-based authentication service that handles JWT token verification and refresh functionality.

## Features

- JWT token verification
- Token refresh mechanism
- Error handling with custom AuthenticationError
- Logging integration

## Prerequisites

- Node.js (v14 or higher)
- pnpm
- TypeScript

## Environment Variables

The service requires the following environment variables:

- `AUTH_SERVICE_URL`: The base URL for the authentication service (defaults to 'https://lumaapi.onrender.com/api/v1')

## Installation

1. Clone the repository:
```bash
git clone https://github.com/Ismail-Mirza/luma_chat.git
cd luma_chat
```

2. Install dependencies:
```bash
pnpm install

```

3. Set up environment variables:
Create a `.env` file in the root directory and add:
```
AUTH_SERVICE_URL=your_auth_service_url
```

## Usage

The service provides two main functionalities:

### Token Verification

```typescript
import { authService } from './services/auth.service';

try {
  const userData = await authService.verifyToken('your-jwt-token');
  // Handle verified user data
} catch (error) {
  // Handle authentication error
}
```

### Token Refresh

```typescript
import { authService } from './services/auth.service';

try {
  const { accessToken, refreshToken } = await authService.refreshToken('your-refresh-token');
  // Use new tokens
} catch (error) {
  // Handle refresh error
}
```

## Error Handling

The service uses a custom `AuthenticationError` class for error handling. All authentication-related errors are logged using the integrated logger.

## API Endpoints

The service interacts with the following endpoints:

- `POST /users/jwt/verify/` - Verify JWT token
- `POST /users/jwt/refresh/` - Refresh JWT token

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details. 