import express from 'express';
import Faculty from '../models/Faculty.js';
import Student from '../models/Student.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import User from '../models/User.js';
import { hashPassword, validatePassword } from '../utils/passwords.js';
import { ApiError, pagination, publicUser, requireObjectId, searchFilter } from '../utils/api.js';
import { USER_ROLES } from '../config/auth.js';

const userRouter = express.Router();
const adminOnly = [authenticate, authorizeRoles(USER_ROLES.ADMIN)];

userRouter.get('/', ...adminOnly, async (request, response) => {
  const { page, limit, skip } = pagination(request);
  const filter = searchFilter(request, ['email']);
  if (request.query.role) {
    if (!Object.values(USER_ROLES).includes(request.query.role)) {
      throw new ApiError(400, 'Role must be admin, faculty, or student.');
    }
    filter.role = request.query.role;
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter)
  ]);

  return response.json({
    items: users.map(publicUser),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
});

userRouter.get('/:id', ...adminOnly, async (request, response) => {
  const id = requireObjectId(request.params.id, 'User ID');
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return response.json({ user: publicUser(user) });
});

userRouter.post('/', ...adminOnly, async (request, response) => {
  const { email, password, role } = request.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new ApiError(400, 'Email, password, and role are required.');
  }
  if (!Object.values(USER_ROLES).includes(role)) {
    throw new ApiError(400, 'Role must be admin, faculty, or student.');
  }

  const user = await User.create({
    email: email.trim().toLowerCase(),
    passwordHash: await hashPassword(password),
    role
  });

  return response.status(201).json({ user: publicUser(user) });
});

userRouter.patch('/:id', ...adminOnly, async (request, response) => {
  const id = requireObjectId(request.params.id, 'User ID');
  const changes = {};
  const { isActive, password } = request.body || {};
  const { role } = request.body || {};

  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') {
      throw new ApiError(400, 'isActive must be a boolean.');
    }
    changes.isActive = isActive;
  }

  if (password !== undefined) {
    validatePassword(password);
    changes.passwordHash = await hashPassword(password);
  }

  if (role !== undefined) {
    if (!Object.values(USER_ROLES).includes(role)) {
      throw new ApiError(400, 'Role must be admin, faculty, or student.');
    }
    if (id === request.user.id && role !== request.user.role) {
      throw new ApiError(400, 'You cannot change your own role.');
    }
    const existing = await User.findById(id);
    if (!existing) {
      throw new ApiError(404, 'User not found.');
    }
    if (role !== existing.role) {
      const profileExists = await Promise.all([
        Student.exists({ user: id }),
        Faculty.exists({ user: id })
      ]);
      if (profileExists.some(Boolean)) {
        throw new ApiError(409, 'Remove the linked profile before changing this account role.');
      }
    }
    changes.role = role;
  }

  if (isActive === false && id === request.user.id) {
    throw new ApiError(400, 'You cannot deactivate your own account.');
  }

  if (!Object.keys(changes).length) {
    throw new ApiError(400, 'Provide isActive, password, or role to update.');
  }

  const user = await User.findByIdAndUpdate(id, changes, {
    new: true,
    runValidators: true
  });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return response.json({ user: publicUser(user) });
});

userRouter.delete('/:id', ...adminOnly, async (request, response) => {
  const id = requireObjectId(request.params.id, 'User ID');
  if (id === request.user.id) {
    throw new ApiError(400, 'You cannot deactivate your own account.');
  }

  const user = await User.findByIdAndUpdate(id, { isActive: false }, { new: true });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return response.json({ user: publicUser(user) });
});

export default userRouter;
