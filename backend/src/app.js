import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import licenseRoutes from './routes/licenseRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Software License Management System API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/licenses', licenseRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
