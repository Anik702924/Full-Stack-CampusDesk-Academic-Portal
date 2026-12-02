import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import assessmentRouter from './routes/assessmentRoutes.js';
import attendanceRouter from './routes/attendanceRoutes.js';
import authRouter from './routes/authRoutes.js';
import catalogRouter from './routes/catalogRoutes.js';
import dashboardRouter from './routes/dashboardRoutes.js';
import peopleRouter from './routes/peopleRoutes.js';
import userRouter from './routes/userRoutes.js';
import { sendApiError } from './utils/api.js';

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/health', (_request, response) => {
  response.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api', catalogRouter);
app.use('/api', peopleRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api', assessmentRouter);
app.use('/api/dashboard', dashboardRouter);

app.use((_request, response) => {
  response.status(404).json({ error: 'Route not found.' });
});

app.use(sendApiError);

export default app;
