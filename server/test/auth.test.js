import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import { getAuthCookieOptions, USER_ROLES } from '../src/config/auth.js';
import { authorizeRoles } from '../src/middleware/auth.js';
import { hashPassword, validatePassword } from '../src/utils/passwords.js';

function runRoleGuard(role, userRole) {
  const request = userRole ? { user: { role: userRole } } : {};
  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
  let nextCalled = false;

  authorizeRoles(role)(request, response, () => {
    nextCalled = true;
  });

  return { response, nextCalled };
}

test('bcrypt password hashes verify only the original password', async () => {
  const password = 'correct-horse-battery';
  const hash = await hashPassword(password);

  assert.notEqual(hash, password);
  assert.match(hash, /^\$2[aby]\$/);

  assert.equal(await bcrypt.compare(password, hash), true);
  assert.equal(await bcrypt.compare('different-password', hash), false);
});

test('password policy rejects short and overlong passwords', () => {
  assert.throws(() => validatePassword('short'), /at least 12 characters/);
  assert.throws(() => validatePassword('é'.repeat(37)), /72 UTF-8 bytes/);
  assert.doesNotThrow(() => validatePassword('a-valid-long-password'));
});

test('each supported role can pass its matching role guard', () => {
  for (const role of Object.values(USER_ROLES)) {
    const { response, nextCalled } = runRoleGuard(role, role);
    assert.equal(nextCalled, true);
    assert.equal(response.statusCode, null);
  }
});

test('role guard rejects a different role and a missing authenticated user', () => {
  const denied = runRoleGuard(USER_ROLES.ADMIN, USER_ROLES.STUDENT);
  assert.equal(denied.nextCalled, false);
  assert.equal(denied.response.statusCode, 403);

  const unauthenticated = runRoleGuard(USER_ROLES.FACULTY);
  assert.equal(unauthenticated.nextCalled, false);
  assert.equal(unauthenticated.response.statusCode, 401);
});

test('role guard rejects unknown role names', () => {
  assert.throws(() => authorizeRoles('superuser'), /valid user roles/);
});

test('JWT cookie is sent to API routes, not only authentication routes', () => {
  assert.equal(getAuthCookieOptions().path, '/api');
});
