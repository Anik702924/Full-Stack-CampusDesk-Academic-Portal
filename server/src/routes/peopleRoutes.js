import express from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import Course from '../models/Course.js';
import Department from '../models/Department.js';
import Faculty from '../models/Faculty.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import User from '../models/User.js';
import { USER_ROLES } from '../config/auth.js';
import { ApiError, pagination, requireObjectId, searchFilter } from '../utils/api.js';
import { hashPassword } from '../utils/passwords.js';

const peopleRouter = express.Router();
const adminOnly = [authenticate, authorizeRoles(USER_ROLES.ADMIN)];

async function findOrCreateAccount({ body, role, ProfileModel }) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email) {
    throw new ApiError(400, 'A valid email is required for the account.');
  }

  let user;
  let created = false;
  if (body.userId) {
    user = await User.findById(requireObjectId(body.userId, 'User ID'));
  } else {
    user = await User.findOne({ email });
  }

  if (user) {
    if (user.role !== role) {
      throw new ApiError(409, `The linked account must have the ${role} role.`);
    }
    if (!user.isActive) {
      throw new ApiError(409, 'The linked account is inactive.');
    }
    if (user.email !== email) {
      throw new ApiError(400, 'Profile email must match the linked account email.');
    }
    if (await ProfileModel.exists({ user: user._id })) {
      throw new ApiError(409, 'This account already has a profile.');
    }
  } else {
    if (body.userId) {
      throw new ApiError(404, 'User account not found.');
    }
    if (typeof body.password !== 'string') {
      throw new ApiError(400, 'Password is required when creating a new account.');
    }
    user = await User.create({
      email,
      passwordHash: await hashPassword(body.password),
      role
    });
    created = true;
  }

  return { user, created, email };
}

peopleRouter.get('/students', authenticate, async (request, response) => {
  const options = pagination(request);
  const filter = searchFilter(request, ['name', 'rollNumber', 'email']);
  if (request.user.role === USER_ROLES.STUDENT) {
    const ownProfile = await Student.findOne({ user: request.user.id });
    if (!ownProfile) {
      throw new ApiError(404, 'Student profile not found.');
    }
    filter._id = ownProfile._id;
  } else if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ user: request.user.id });
    if (!faculty) {
      throw new ApiError(404, 'Faculty profile not found.');
    }
    const assignedSubjects = await Subject.find({ faculty: faculty._id, isActive: true }).distinct('course');
    filter.course = { $in: assignedSubjects };
  }

  if (request.query.course) {
    const courseId = requireObjectId(request.query.course, 'Course ID');
    if (filter.course && !filter.course.$in.some((id) => id.toString() === courseId)) {
      throw new ApiError(403, 'You cannot view students outside your assigned courses.');
    }
    filter.course = courseId;
  }

  const [items, total] = await Promise.all([
    Student.find(filter)
      .populate('department', 'name code')
      .populate('course', 'name code')
      .sort({ name: 1 })
      .skip(options.skip)
      .limit(options.limit),
    Student.countDocuments(filter)
  ]);
  return response.json({
    items,
    pagination: { page: options.page, limit: options.limit, total, pages: Math.ceil(total / options.limit) }
  });
});

peopleRouter.get('/students/:id', authenticate, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Student ID');
  const student = await Student.findById(id)
    .populate('department', 'name code')
    .populate('course', 'name code');
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }
  if (request.user.role === USER_ROLES.STUDENT) {
    if (student.user?.toString() !== request.user.id) {
      throw new ApiError(403, 'You can only view your own profile.');
    }
  } else if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ user: request.user.id });
    const assigned = faculty && await Subject.exists({
      faculty: faculty._id,
      course: student.course._id,
      isActive: true
    });
    if (!assigned) {
      throw new ApiError(403, 'You can only view students in your assigned courses.');
    }
  }
  return response.json({ student });
});

peopleRouter.post('/students', ...adminOnly, async (request, response) => {
  const body = request.body || {};
  const department = await Department.findById(requireObjectId(body.department, 'Department ID'));
  const course = await Course.findById(requireObjectId(body.course, 'Course ID'));
  if (!department?.isActive || !course?.isActive || course.department.toString() !== department._id.toString()) {
    throw new ApiError(400, 'Select an active course that belongs to the active department.');
  }
  if (!Number.isInteger(body.semester) || body.semester < 1 || body.semester > course.durationSemesters) {
    throw new ApiError(400, 'Semester must be within the course duration.');
  }

  const account = await findOrCreateAccount({ body, role: USER_ROLES.STUDENT, ProfileModel: Student });
  try {
    const student = await Student.create({
      ...body,
      email: account.email,
      user: account.user._id
    });
    return response.status(201).json({ student });
  } catch (error) {
    if (account.created) {
      await User.findByIdAndDelete(account.user._id);
    }
    throw error;
  }
});

peopleRouter.patch('/students/:id', ...adminOnly, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Student ID');
  const student = await Student.findById(id);
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  const body = request.body || {};
  const allowed = ['rollNumber', 'name', 'phone', 'department', 'course', 'semester', 'enrollmentDate', 'status'];
  for (const key of allowed) {
    if (body[key] !== undefined) {
      student[key] = body[key];
    }
  }
  const course = await Course.findById(student.course);
  const department = await Department.findById(student.department);
  if (!course?.isActive || !department?.isActive || course.department.toString() !== department._id.toString()) {
    throw new ApiError(400, 'Student course must belong to the selected active department.');
  }
  if (student.semester > course.durationSemesters) {
    throw new ApiError(400, 'Semester must be within the course duration.');
  }
  await student.save();
  if (student.user && body.status !== undefined) {
    await User.findByIdAndUpdate(student.user, { isActive: body.status === 'active' });
  }
  return response.json({ student });
});

peopleRouter.delete('/students/:id', ...adminOnly, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Student ID');
  const student = await Student.findByIdAndUpdate(id, { status: 'inactive' }, { new: true });
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }
  if (student.user) {
    await User.findByIdAndUpdate(student.user, { isActive: false });
  }
  return response.json({ student });
});

peopleRouter.get('/faculty', authenticate, async (request, response) => {
  const options = pagination(request);
  const filter = searchFilter(request, ['name', 'employeeId', 'email']);
  if (request.user.role === USER_ROLES.FACULTY) {
    filter.user = request.user.id;
  } else if (request.user.role !== USER_ROLES.ADMIN) {
    throw new ApiError(403, 'Only admins and faculty can view faculty profiles.');
  }

  const [items, total] = await Promise.all([
    Faculty.find(filter).populate('department', 'name code').sort({ name: 1 }).skip(options.skip).limit(options.limit),
    Faculty.countDocuments(filter)
  ]);
  return response.json({
    items,
    pagination: { page: options.page, limit: options.limit, total, pages: Math.ceil(total / options.limit) }
  });
});

peopleRouter.get('/faculty/:id', authenticate, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Faculty ID');
  const faculty = await Faculty.findById(id).populate('department', 'name code');
  if (!faculty) {
    throw new ApiError(404, 'Faculty member not found.');
  }
  if (request.user.role === USER_ROLES.FACULTY && faculty.user?.toString() !== request.user.id) {
    throw new ApiError(403, 'You can only view your own profile.');
  }
  if (request.user.role === USER_ROLES.STUDENT) {
    throw new ApiError(403, 'Students cannot view faculty profiles.');
  }
  return response.json({ faculty });
});

peopleRouter.post('/faculty', ...adminOnly, async (request, response) => {
  const body = request.body || {};
  const department = await Department.findById(requireObjectId(body.department, 'Department ID'));
  if (!department?.isActive) {
    throw new ApiError(404, 'Active department not found.');
  }
  const account = await findOrCreateAccount({ body, role: USER_ROLES.FACULTY, ProfileModel: Faculty });
  try {
    const faculty = await Faculty.create({
      ...body,
      email: account.email,
      user: account.user._id
    });
    return response.status(201).json({ faculty });
  } catch (error) {
    if (account.created) {
      await User.findByIdAndDelete(account.user._id);
    }
    throw error;
  }
});

peopleRouter.patch('/faculty/:id', ...adminOnly, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Faculty ID');
  const faculty = await Faculty.findById(id);
  if (!faculty) {
    throw new ApiError(404, 'Faculty member not found.');
  }

  const body = request.body || {};
  const allowed = ['employeeId', 'name', 'phone', 'department', 'designation', 'isActive'];
  for (const key of allowed) {
    if (body[key] !== undefined) {
      faculty[key] = body[key];
    }
  }
  if (body.department !== undefined) {
    const department = await Department.findById(requireObjectId(body.department, 'Department ID'));
    if (!department?.isActive) {
      throw new ApiError(404, 'Active department not found.');
    }
  }
  await faculty.save();
  if (faculty.user && body.isActive !== undefined) {
    await User.findByIdAndUpdate(faculty.user, { isActive: body.isActive });
  }
  return response.json({ faculty });
});

peopleRouter.delete('/faculty/:id', ...adminOnly, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Faculty ID');
  const faculty = await Faculty.findByIdAndUpdate(id, { isActive: false }, { new: true });
  if (!faculty) {
    throw new ApiError(404, 'Faculty member not found.');
  }
  await User.findByIdAndUpdate(faculty.user, { isActive: false });
  await Subject.updateMany({ faculty: faculty._id }, { $unset: { faculty: 1 } });
  return response.json({ faculty });
});

export default peopleRouter;
