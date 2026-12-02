import express from 'express';
import { authenticate } from '../middleware/auth.js';
import Attendance from '../models/Attendance.js';
import Course from '../models/Course.js';
import Department from '../models/Department.js';
import Faculty from '../models/Faculty.js';
import Mark from '../models/Mark.js';
import Result from '../models/Result.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import User from '../models/User.js';
import { USER_ROLES } from '../config/auth.js';
import { ApiError } from '../utils/api.js';

const dashboardRouter = express.Router();

dashboardRouter.get('/', authenticate, async (request, response) => {
  if (request.user.role === USER_ROLES.ADMIN) {
    const [
      students,
      faculty,
      departments,
      courses,
      subjects,
      users,
      attendanceToday
    ] = await Promise.all([
      Student.countDocuments({ status: 'active' }),
      Faculty.countDocuments({ isActive: true }),
      Department.countDocuments({ isActive: true }),
      Course.countDocuments({ isActive: true }),
      Subject.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: true }),
      Attendance.countDocuments({
        date: {
          $gte: new Date(new Date().setUTCHours(0, 0, 0, 0)),
          $lt: new Date(new Date().setUTCHours(24, 0, 0, 0))
        }
      })
    ]);
    return response.json({
      role: USER_ROLES.ADMIN,
      totals: { students, faculty, departments, courses, subjects, users, attendanceToday }
    });
  }

  if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ user: request.user.id, isActive: true });
    if (!faculty) {
      throw new ApiError(404, 'Active faculty profile not found.');
    }
    const subjects = await Subject.find({ faculty: faculty._id, isActive: true }).select('_id course');
    const subjectIds = subjects.map((subject) => subject._id);
    const courseIds = [...new Set(subjects.map((subject) => subject.course.toString()))];
    const [students, attendance, present, absent] = await Promise.all([
      Student.countDocuments({ course: { $in: courseIds }, status: 'active' }),
      Attendance.countDocuments({ subject: { $in: subjectIds } }),
      Attendance.countDocuments({ subject: { $in: subjectIds }, status: 'present' }),
      Attendance.countDocuments({ subject: { $in: subjectIds }, status: 'absent' })
    ]);
    return response.json({
      role: USER_ROLES.FACULTY,
      faculty: { id: faculty._id, name: faculty.name, employeeId: faculty.employeeId },
      totals: {
        subjects: subjects.length,
        courses: courseIds.length,
        students,
        attendanceRecords: attendance,
        attendancePercentage: present + absent
          ? Math.round((present / (present + absent)) * 10000) / 100
          : 0
      }
    });
  }

  const student = await Student.findOne({ user: request.user.id, status: 'active' })
    .populate('course', 'name code')
    .populate('department', 'name code');
  if (!student) {
    throw new ApiError(404, 'Active student profile not found.');
  }
  const [present, absent, leave, recentMarks, recentResults] = await Promise.all([
    Attendance.countDocuments({ student: student._id, status: 'present' }),
    Attendance.countDocuments({ student: student._id, status: 'absent' }),
    Attendance.countDocuments({ student: student._id, status: 'leave' }),
    Mark.find({ student: student._id })
      .populate('subject', 'name code')
      .sort({ createdAt: -1 })
      .limit(5),
    Result.find({ student: student._id, status: 'published' })
      .populate('course', 'name code')
      .sort({ academicYear: -1, semester: -1 })
      .limit(5)
  ]);
  const denominator = present + absent;
  return response.json({
    role: USER_ROLES.STUDENT,
    student,
    totals: {
      attendance: present + absent + leave,
      present,
      absent,
      leave,
      attendancePercentage: denominator ? Math.round((present / denominator) * 10000) / 100 : 0
    },
    recentMarks,
    recentResults
  });
});

export default dashboardRouter;
