import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
// import { errorHandler } from './middleware/error.middleware';
import chatRoutes from './routes/chat.route';
import reportRoutes from './routes/report.route';
import moderatorRoutes from './routes/moderator.route';
import { errorHandler } from './middleware/error.middleware';

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3001',
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
app.use('/api', limiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (_, res) => {
  res.status(200).json({ status: 'ok' });
});

// Routes
app.use('/api/chat', chatRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/moderator', moderatorRoutes);

// Error handling
app.use(errorHandler);

export default app;