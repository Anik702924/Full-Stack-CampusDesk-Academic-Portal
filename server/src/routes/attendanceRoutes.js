import express from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import Attendance from '../models/Attendance.js';
import Faculty from '../models/Faculty.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import { USER_ROLES } from '../config/auth.js';
import { ApiError, pagination, requireObjectId } from '../utils/api.js';

const attendanceRouter = express.Router();

function parseDateOnly(value, label) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, `${label} must use YYYY-MM-DD format.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, `${label} is not a valid date.`);
  }
  return date;
}

async function scopedFilter(request) {
  const filter = {};
  if (request.query.subject) {
    filter.subject = requireObjectId(request.query.subject, 'Subject ID');
  }
  if (request.query.student) {
    filter.student = requireObjectId(request.query.student, 'Student ID');
  }
  if (request.query.from || request.query.to) {
    filter.date = {};
    if (request.query.from) {
      filter.date.$gte = parseDateOnly(request.query.from, 'from');
    }
    if (request.query.to) {
      const endDate = parseDateOnly(request.query.to, 'to');
      endDate.setUTCDate(endDate.getUTCDate() + 1);
      filter.date.$lt = endDate;
    }
    if (filter.date.$gte && filter.date.$lt && filter.date.$gte >= filter.date.$lt) {
      throw new ApiError(400, 'from must be on or before to.');
    }
  }

  if (request.user.role === USER_ROLES.STUDENT) {
    const student = await Student.findOne({ user: request.user.id });
    if (!student) {
      throw new ApiError(404, 'Student profile not found.');
    }
    if (filter.student && filter.student.toString() !== student._id.toString()) {
      throw new ApiError(403, 'You can only view your own attendance.');
    }
    filter.student = student._id;
  } else if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ user: request.user.id });
    if (!faculty) {
      throw new ApiError(404, 'Faculty profile not found.');
    }
    const assigned = await Subject.find({ faculty: faculty._id }).distinct('_id');
    if (filter.subject && !assigned.some((id) => id.toString() === filter.subject.toString())) {
      throw new ApiError(403, 'You can only view attendance for your assigned subjects.');
    }
    if (!filter.subject) {
      filter.subject = { $in: assigned };
    }
  }

  return filter;
}

attendanceRouter.get('/', authenticate, async (request, response) => {
  const filter = await scopedFilter(request);
  const { page, limit, skip } = pagination(request);
  const [items, total] = await Promise.all([
    Attendance.find(filter)
      .populate('student', 'name rollNumber')
      .populate('subject', 'name code course')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit),
    Attendance.countDocuments(filter)
  ]);
  return response.json({
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
});

attendanceRouter.get('/summary', authenticate, async (request, response) => {
  const filter = await scopedFilter(request);
  const [present, absent, leave] = await Promise.all(
    ['present', 'absent', 'leave'].map((status) => Attendance.countDocuments({ ...filter, status }))
  );
  const totals = { present, absent, leave };
  const denominator = totals.present + totals.absent;
  return response.json({
    ...totals,
    total: totals.present + totals.absent + totals.leave,
    percentage: denominator ? Math.round((totals.present / denominator) * 10000) / 100 : 0,
    percentageNote: 'Leave entries are excluded from the attendance percentage.'
  });
});

attendanceRouter.get('/:id', authenticate, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Attendance ID');
  const filter = await scopedFilter(request);
  const attendance = await Attendance.findOne({ _id: id, ...filter })
    .populate('student', 'name rollNumber')
    .populate('subject', 'name code');
  if (!attendance) {
    throw new ApiError(404, 'Attendance record not found.');
  }
  return response.json({ attendance });
});

attendanceRouter.post(
  '/batch',
  authenticate,
  authorizeRoles(USER_ROLES.FACULTY),
  async (request, response) => {
    const { subject: subjectId, date: dateValue, entries } = request.body || {};
    const subject = await Subject.findById(requireObjectId(subjectId, 'Subject ID'));
    if (!subject || !subject.isActive) {
      throw new ApiError(404, 'Active subject not found.');
    }
    const faculty = await Faculty.findOne({ user: request.user.id, isActive: true });
    if (!faculty || subject.faculty?.toString() !== faculty._id.toString()) {
      throw new ApiError(403, 'You can only mark attendance for your assigned subjects.');
    }
    if (!Array.isArray(entries) || entries.length === 0 || entries.length > 200) {
      throw new ApiError(400, 'Provide between 1 and 200 attendance entries.');
    }
    const date = parseDateOnly(dateValue, 'date');
    const studentIds = entries.map((entry) => requireObjectId(entry.student, 'Student ID'));
    if (new Set(studentIds.map(String)).size !== studentIds.length) {
      throw new ApiError(400, 'A student may appear only once in a batch.');
    }
    for (const entry of entries) {
      if (!['present', 'absent', 'leave'].includes(entry.status)) {
        throw new ApiError(400, 'Attendance status must be present, absent, or leave.');
      }
    }

    const students = await Student.find({
      _id: { $in: studentIds },
      course: subject.course,
      status: 'active'
    }).select('_id');
    if (students.length !== studentIds.length) {
      throw new ApiError(400, 'Every student must be active and enrolled in the subject course.');
    }

    await Attendance.bulkWrite(entries.map((entry, index) => ({
      updateOne: {
        filter: { student: studentIds[index], subject: subject._id, date },
        update: {
          $set: {
            status: entry.status,
            remarks: entry.remarks,
            markedBy: faculty._id
          }
        },
        upsert: true
      }
    })));

    const records = await Attendance.find({ subject: subject._id, date, student: { $in: studentIds } })
      .populate('student', 'name rollNumber')
      .populate('subject', 'name code');
    return response.status(201).json({ items: records });
  }
);

attendanceRouter.patch('/:id', authenticate, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Attendance ID');
  const attendance = await Attendance.findById(id).populate('subject', 'faculty');
  if (!attendance) {
    throw new ApiError(404, 'Attendance record not found.');
  }
  if (request.user.role === USER_ROLES.STUDENT) {
    throw new ApiError(403, 'Students cannot edit attendance.');
  }
  if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ user: request.user.id });
    if (!faculty || attendance.subject.faculty?.toString() !== faculty._id.toString()) {
      throw new ApiError(403, 'You can only edit attendance for your assigned subjects.');
    }
  } else if (request.user.role !== USER_ROLES.ADMIN) {
    throw new ApiError(403, 'You do not have permission to edit attendance.');
  }

  const { status, remarks } = request.body || {};
  if (status !== undefined) {
    if (!['present', 'absent', 'leave'].includes(status)) {
      throw new ApiError(400, 'Attendance status must be present, absent, or leave.');
    }
    attendance.status = status;
  }
  if (remarks !== undefined) {
    attendance.remarks = remarks;
  }
  if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ user: request.user.id });
    attendance.markedBy = faculty._id;
  }
  await attendance.save();
  return response.json({ attendance });
});

attendanceRouter.delete('/:id', authenticate, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Attendance ID');
  const attendance = await Attendance.findById(id).populate('subject', 'faculty');
  if (!attendance) {
    throw new ApiError(404, 'Attendance record not found.');
  }
  if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await Faculty.findOne({ user: request.user.id });
    if (!faculty || attendance.subject.faculty?.toString() !== faculty._id.toString()) {
      throw new ApiError(403, 'You can only delete attendance for your assigned subjects.');
    }
  } else if (request.user.role !== USER_ROLES.ADMIN) {
    throw new ApiError(403, 'You do not have permission to delete attendance.');
  }
  await attendance.deleteOne();
  return response.sendStatus(204);
});

export default attendanceRouter;
