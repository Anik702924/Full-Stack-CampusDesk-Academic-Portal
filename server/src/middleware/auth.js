import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AUTH_TOKEN_COOKIE, USER_ROLES, verifyAccessToken } from '../config/auth.js';

const validRoles = new Set(Object.values(USER_ROLES));

export async function authenticate(request, response, next) {
  const token = request.cookies?.[AUTH_TOKEN_COOKIE];

  if (!token) {
    return response.status(401).json({ error: 'Authentication required.' });
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return response.status(401).json({ error: 'Authentication required.' });
    }

    return next(error);
  }

  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    return response.status(401).json({ error: 'Authentication required.' });
  }

  const user = await User.findById(payload.sub).select('email role isActive');
  if (!user || !user.isActive) {
    return response.status(401).json({ error: 'Authentication required.' });
  }

  request.user = {
    id: user._id.toString(),
    email: user.email,
    role: user.role
  };

  return next();
}

export function authorizeRoles(...roles) {
  if (roles.length === 0 || roles.some((role) => !validRoles.has(role))) {
    throw new Error('authorizeRoles requires one or more valid user roles.');
  }

  const allowedRoles = new Set(roles);

  return (request, response, next) => {
    if (!request.user) {
      return response.status(401).json({ error: 'Authentication required.' });
    }

    if (!allowedRoles.has(request.user.role)) {
      return response.status(403).json({ error: 'You do not have permission to access this resource.' });
    }

    return next();
  };
}
