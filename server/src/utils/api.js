import mongoose from 'mongoose';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function requireObjectId(value, label) {
  if (!mongoose.isValidObjectId(value)) {
    throw new ApiError(400, `${label} must be a valid ID.`);
  }

  return value;
}

export function requireFields(body, fields) {
  const missing = fields.filter((field) => body?.[field] === undefined || body[field] === '');
  if (missing.length) {
    throw new ApiError(400, `Required fields: ${missing.join(', ')}.`);
  }
}

export function pagination(request) {
  const page = Math.max(1, Number.parseInt(request.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 25));
  return { page, limit, skip: (page - 1) * limit };
}

export function searchFilter(request, fields) {
  const search = typeof request.query.search === 'string' ? request.query.search.trim() : '';
  if (!search) {
    return {};
  }

  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return {
    $or: fields.map((field) => ({
      [field]: { $regex: escaped, $options: 'i' }
    }))
  };
}

export function sendApiError(error, _request, response, _next) {
  if (error instanceof ApiError) {
    return response.status(error.status).json({ error: error.message });
  }

  if (error?.type === 'entity.parse.failed') {
    return response.status(400).json({ error: 'Request body must contain valid JSON.' });
  }

  if (error?.type === 'entity.too.large') {
    return response.status(413).json({ error: 'Request body is too large.' });
  }

  if (error?.name === 'ValidationError') {
    return response.status(400).json({ error: error.message });
  }

  if (error?.name === 'CastError') {
    return response.status(400).json({ error: 'A supplied ID or value is invalid.' });
  }

  if (error?.code === 11000) {
    return response.status(409).json({ error: 'A record with the same unique value already exists.' });
  }

  console.error(error);
  return response.status(500).json({ error: 'Internal server error.' });
}

export function publicUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}
