import express from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import Course from '../models/Course.js';
import Department from '../models/Department.js';
import Faculty from '../models/Faculty.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import Mark from '../models/Mark.js';
import Result from '../models/Result.js';
import { USER_ROLES } from '../config/auth.js';
import { ApiError, pagination, requireObjectId, searchFilter } from '../utils/api.js';

const catalogRouter = express.Router();
const requireAdmin = [authenticate, authorizeRoles(USER_ROLES.ADMIN)];
const requireUser = [authenticate];

function listOptions(request, fields) {
  const { page, limit, skip } = pagination(request);
  return { page, limit, skip, filter: searchFilter(request, fields) };
}

async function ensureDepartment(id) {
  const department = await Department.findById(requireObjectId(id, 'Department ID'));
  if (!department || !department.isActive) {
    throw new ApiError(404, 'Active department not found.');
  }
  return department;
}

async function ensureCourse(id) {
  const course = await Course.findById(requireObjectId(id, 'Course ID'));
  if (!course || !course.isActive) {
    throw new ApiError(404, 'Active course not found.');
  }
  return course;
}

async function ensureFaculty(id) {
  const faculty = await Faculty.findById(requireObjectId(id, 'Faculty ID'));
  if (!faculty || !faculty.isActive) {
    throw new ApiError(404, 'Active faculty member not found.');
  }
  return faculty;
}

catalogRouter.get('/departments', ...requireUser, async (request, response) => {
  const options = listOptions(request, ['name', 'code']);
  options.filter.isActive = request.query.includeInactive === 'true' && request.user.role === USER_ROLES.ADMIN
    ? { $in: [true, false] }
    : true;
  const [items, total] = await Promise.all([
    Department.find(options.filter).sort({ name: 1 }).skip(options.skip).limit(options.limit),
    Department.countDocuments(options.filter)
  ]);
  return response.json({
    items,
    pagination: { page: options.page, limit: options.limit, total, pages: Math.ceil(total / options.limit) }
  });
});

catalogRouter.get('/departments/:id', ...requireUser, async (request, response) => {
  const department = await Department.findById(requireObjectId(request.params.id, 'Department ID'));
  if (!department || (!department.isActive && request.user.role !== USER_ROLES.ADMIN)) {
    throw new ApiError(404, 'Department not found.');
  }
  return response.json({ department });
});

catalogRouter.post('/departments', ...requireAdmin, async (request, response) => {
  const department = await Department.create(request.body || {});
  return response.status(201).json({ department });
});

catalogRouter.patch('/departments/:id', ...requireAdmin, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Department ID');
  const allowed = ['name', 'code', 'description', 'isActive'];
  const changes = Object.fromEntries(Object.entries(request.body || {}).filter(([key]) => allowed.includes(key)));
  if (!Object.keys(changes).length) {
    throw new ApiError(400, 'Provide department fields to update.');
  }
  const department = await Department.findByIdAndUpdate(id, changes, { new: true, runValidators: true });
  if (!department) {
    throw new ApiError(404, 'Department not found.');
  }
  return response.json({ department });
});

catalogRouter.delete('/departments/:id', ...requireAdmin, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Department ID');
  if (await Course.exists({ department: id })) {
    throw new ApiError(409, 'Department still has courses; deactivate it instead.');
  }
  const department = await Department.findByIdAndDelete(id);
  if (!department) {
    throw new ApiError(404, 'Department not found.');
  }
  return response.sendStatus(204);
});

catalogRouter.get('/courses', ...requireUser, async (request, response) => {
  const options = listOptions(request, ['name', 'code']);
  options.filter.isActive = true;
  if (request.query.department) {
    options.filter.department = requireObjectId(request.query.department, 'Department ID');
  }
  const [items, total] = await Promise.all([
    Course.find(options.filter).populate('department', 'name code').sort({ name: 1 }).skip(options.skip).limit(options.limit),
    Course.countDocuments(options.filter)
  ]);
  return response.json({
    items,
    pagination: { page: options.page, limit: options.limit, total, pages: Math.ceil(total / options.limit) }
  });
});

catalogRouter.get('/courses/:id', ...requireUser, async (request, response) => {
  const course = await Course.findById(requireObjectId(request.params.id, 'Course ID'))
    .populate('department', 'name code');
  if (!course || (!course.isActive && request.user.role !== USER_ROLES.ADMIN)) {
    throw new ApiError(404, 'Course not found.');
  }
  return response.json({ course });
});

catalogRouter.post('/courses', ...requireAdmin, async (request, response) => {
  const body = request.body || {};
  await ensureDepartment(body.department);
  const course = await Course.create(body);
  return response.status(201).json({ course });
});

catalogRouter.patch('/courses/:id', ...requireAdmin, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Course ID');
  const existing = await Course.findById(id);
  if (!existing) {
    throw new ApiError(404, 'Course not found.');
  }
  const allowed = ['name', 'code', 'department', 'durationSemesters', 'isActive'];
  const changes = Object.fromEntries(Object.entries(request.body || {}).filter(([key]) => allowed.includes(key)));
  if (!Object.keys(changes).length) {
    throw new ApiError(400, 'Provide course fields to update.');
  }
  if (changes.department) {
    await ensureDepartment(changes.department);
    if (changes.department.toString() !== existing.department.toString()) {
      const dependencies = await Promise.all([
        Subject.exists({ course: id }),
        Student.exists({ course: id })
      ]);
      if (dependencies.some(Boolean)) {
        throw new ApiError(409, 'Course department cannot change while it has subjects or students.');
      }
    }
  }
  if (changes.durationSemesters !== undefined) {
    const [highestSubject, highestStudent] = await Promise.all([
      Subject.findOne({ course: id }).sort({ semester: -1 }).select('semester'),
      Student.findOne({ course: id }).sort({ semester: -1 }).select('semester')
    ]);
    const highestSemester = Math.max(highestSubject?.semester || 0, highestStudent?.semester || 0);
    if (changes.durationSemesters < highestSemester) {
      throw new ApiError(409, 'Course duration cannot be shorter than an existing subject or student semester.');
    }
  }
  const course = await Course.findByIdAndUpdate(id, changes, { new: true, runValidators: true })
    .populate('department', 'name code');
  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }
  return response.json({ course });
});

catalogRouter.delete('/courses/:id', ...requireAdmin, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Course ID');
  const inUse = await Promise.all([
    Subject.exists({ course: id }),
    Student.exists({ course: id }),
    Result.exists({ course: id })
  ]);
  if (inUse.some(Boolean)) {
    throw new ApiError(409, 'Course still has subjects, students, or results; deactivate it instead.');
  }
  const course = await Course.findByIdAndDelete(id);
  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }
  return response.sendStatus(204);
});

catalogRouter.get('/subjects', ...requireUser, async (request, response) => {
  const options = listOptions(request, ['name', 'code']);
  options.filter.isActive = true;
  if (request.query.course) {
    options.filter.course = requireObjectId(request.query.course, 'Course ID');
  }
  if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ user: request.user.id });
    if (!faculty) {
      throw new ApiError(404, 'Faculty profile not found.');
    }
    options.filter.faculty = faculty._id;
  } else if (request.user.role === USER_ROLES.STUDENT) {
    const student = await Student.findOne({ user: request.user.id });
    if (!student) {
      throw new ApiError(404, 'Student profile not found.');
    }
    options.filter.course = student.course;
  }
  const [items, total] = await Promise.all([
    Subject.find(options.filter)
      .populate('course', 'name code department')
      .populate('faculty', 'name employeeId')
      .sort({ semester: 1, name: 1 })
      .skip(options.skip)
      .limit(options.limit),
    Subject.countDocuments(options.filter)
  ]);
  return response.json({
    items,
    pagination: { page: options.page, limit: options.limit, total, pages: Math.ceil(total / options.limit) }
  });
});

catalogRouter.get('/subjects/:id', ...requireUser, async (request, response) => {
  const subject = await Subject.findById(requireObjectId(request.params.id, 'Subject ID'))
    .populate('course', 'name code department')
    .populate('faculty', 'name employeeId');
  if (!subject || (!subject.isActive && request.user.role !== USER_ROLES.ADMIN)) {
    throw new ApiError(404, 'Subject not found.');
  }
  if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ user: request.user.id });
    if (!faculty || subject.faculty?._id.toString() !== faculty._id.toString()) {
      throw new ApiError(403, 'You can only view your assigned subjects.');
    }
  } else if (request.user.role === USER_ROLES.STUDENT) {
    const student = await Student.findOne({ user: request.user.id });
    if (!student || subject.course?._id.toString() !== student.course.toString()) {
      throw new ApiError(403, 'You can only view subjects in your course.');
    }
  }
  return response.json({ subject });
});

catalogRouter.post('/subjects', ...requireAdmin, async (request, response) => {
  const body = request.body || {};
  const course = await ensureCourse(body.course);
  if (body.semester > course.durationSemesters) {
    throw new ApiError(400, 'Subject semester cannot exceed the course duration.');
  }
  if (body.faculty) {
    const faculty = await ensureFaculty(body.faculty);
    if (faculty.department.toString() !== course.department.toString()) {
      throw new ApiError(400, 'Assigned faculty must belong to the course department.');
    }
  }
  const subject = await Subject.create(body);
  return response.status(201).json({ subject });
});

catalogRouter.patch('/subjects/:id', ...requireAdmin, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Subject ID');
  const existing = await Subject.findById(id);
  if (!existing) {
    throw new ApiError(404, 'Subject not found.');
  }
  const allowed = ['name', 'code', 'course', 'semester', 'credits', 'faculty', 'isActive'];
  const changes = Object.fromEntries(Object.entries(request.body || {}).filter(([key]) => allowed.includes(key)));
  if (!Object.keys(changes).length) {
    throw new ApiError(400, 'Provide subject fields to update.');
  }
  const course = await ensureCourse(changes.course || existing.course);
  const semester = changes.semester ?? existing.semester;
  if (semester > course.durationSemesters) {
    throw new ApiError(400, 'Subject semester cannot exceed the course duration.');
  }
  if (changes.faculty) {
    const faculty = await ensureFaculty(changes.faculty);
    if (faculty.department.toString() !== course.department.toString()) {
      throw new ApiError(400, 'Assigned faculty must belong to the course department.');
    }
  }
  const subject = await Subject.findByIdAndUpdate(id, changes, { new: true, runValidators: true })
    .populate('course', 'name code')
    .populate('faculty', 'name employeeId');
  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }
  return response.json({ subject });
});

catalogRouter.delete('/subjects/:id', ...requireAdmin, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Subject ID');
  const inUse = await Promise.all([Attendance.exists({ subject: id }), Mark.exists({ subject: id })]);
  if (inUse.some(Boolean)) {
    throw new ApiError(409, 'Subject has attendance or marks; deactivate it instead.');
  }
  const subject = await Subject.findByIdAndDelete(id);
  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }
  return response.sendStatus(204);
});

export default catalogRouter;
