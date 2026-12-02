import jwt from 'jsonwebtoken';

export const AUTH_TOKEN_COOKIE = 'studentManagementToken';
export const AUTH_TOKEN_TTL_MS = 60 * 60 * 1000;
export const USER_ROLES = Object.freeze({
  ADMIN: 'admin',
  FACULTY: 'faculty',
  STUDENT: 'student'
});

const JWT_ISSUER = 'student-management-api';
const JWT_AUDIENCE = 'student-management-client';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be set to a secret of at least 32 bytes.');
  }

  return secret;
}

export function createAccessToken(userId) {
  return jwt.sign({}, getJwtSecret(), {
    subject: userId,
    expiresIn: '1h',
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE
  });
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api'
  };
}
