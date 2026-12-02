import bcrypt from 'bcryptjs';
import express from 'express';
import User from '../models/User.js';
import {
  AUTH_TOKEN_COOKIE,
  AUTH_TOKEN_TTL_MS,
  createAccessToken,
  getAuthCookieOptions
} from '../config/auth.js';
import { authenticate } from '../middleware/auth.js';

const authRouter = express.Router();

authRouter.post('/login', async (request, response) => {
  const email = typeof request.body?.email === 'string'
    ? request.body.email.trim().toLowerCase()
    : '';
  const password = typeof request.body?.password === 'string'
    ? request.body.password
    : '';

  if (!email || !password) {
    return response.status(400).json({ error: 'Email and password are required.' });
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    return response.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = createAccessToken(user._id.toString());
  response.cookie(AUTH_TOKEN_COOKIE, token, {
    ...getAuthCookieOptions(),
    maxAge: AUTH_TOKEN_TTL_MS
  });

  return response.json({
    user: {
      id: user._id.toString(),
      email: user.email,
      role: user.role
    }
  });
});

authRouter.post('/logout', (_request, response) => {
  response.clearCookie(AUTH_TOKEN_COOKIE, getAuthCookieOptions());
  response.clearCookie(AUTH_TOKEN_COOKIE, { ...getAuthCookieOptions(), path: '/api/auth' });
  return response.sendStatus(204);
});

authRouter.get('/me', authenticate, (request, response) => {
  return response.json({ user: request.user });
});

export default authRouter;
