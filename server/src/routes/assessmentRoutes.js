import express from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import Course from '../models/Course.js';
import Faculty from '../models/Faculty.js';
import Mark from '../models/Mark.js';
import Result from '../models/Result.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import { USER_ROLES } from '../config/auth.js';
import { ApiError, pagination, requireObjectId } from '../utils/api.js';

const assessmentRouter = express.Router();
const adminOnly = [authenticate, authorizeRoles(USER_ROLES.ADMIN)];

async function facultyForRequest(request) {
  const faculty = await Faculty.findOne({ user: request.user.id, isActive: true });
  if (!faculty) {
    throw new ApiError(404, 'Active faculty profile not found.');
  }
  return faculty;
}

async function scopedMarkFilter(request) {
  const filter = {};
  if (request.query.student) {
    filter.student = requireObjectId(request.query.student, 'Student ID');
  }
  if (request.query.subject) {
    filter.subject = requireObjectId(request.query.subject, 'Subject ID');
  }

  if (request.user.role === USER_ROLES.STUDENT) {
    const student = await Student.findOne({ user: request.user.id });
    if (!student) {
      throw new ApiError(404, 'Student profile not found.');
    }
    if (filter.student && filter.student.toString() !== student._id.toString()) {
      throw new ApiError(403, 'You can only view your own marks.');
    }
    filter.student = student._id;
  } else if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await facultyForRequest(request);
    const assigned = await Subject.find({ faculty: faculty._id, isActive: true }).distinct('_id');
    if (filter.subject && !assigned.some((id) => id.toString() === filter.subject.toString())) {
      throw new ApiError(403, 'You can only view marks for your assigned subjects.');
    }
    if (!filter.subject) {
      filter.subject = { $in: assigned };
    }
  }
  return filter;
}

async function ensureFacultyOwnsSubject(faculty, subjectId) {
  const subject = await Subject.findById(requireObjectId(subjectId, 'Subject ID'));
  if (!subject || !subject.isActive) {
    throw new ApiError(404, 'Active subject not found.');
  }
  if (subject.faculty?.toString() !== faculty._id.toString()) {
    throw new ApiError(403, 'You can only enter marks for your assigned subjects.');
  }
  return subject;
}

assessmentRouter.get('/marks', authenticate, async (request, response) => {
  const filter = await scopedMarkFilter(request);
  if (request.query.academicYear) {
    filter.academicYear = request.query.academicYear;
  }
  const { page, limit, skip } = pagination(request);
  const [items, total] = await Promise.all([
    Mark.find(filter)
      .populate('student', 'name rollNumber')
      .populate('subject', 'name code course semester')
      .populate('enteredBy', 'name employeeId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Mark.countDocuments(filter)
  ]);
  return response.json({
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
});

assessmentRouter.get('/marks/:id', authenticate, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Mark ID');
  const filter = await scopedMarkFilter(request);
  const mark = await Mark.findOne({ _id: id, ...filter })
    .populate('student', 'name rollNumber')
    .populate('subject', 'name code course semester')
    .populate('enteredBy', 'name employeeId');
  if (!mark) {
    throw new ApiError(404, 'Mark record not found.');
  }
  return response.json({ mark });
});

assessmentRouter.post(
  '/marks',
  authenticate,
  authorizeRoles(USER_ROLES.FACULTY),
  async (request, response) => {
    const body = request.body || {};
    const faculty = await facultyForRequest(request);
    const subject = await ensureFacultyOwnsSubject(faculty, body.subject);
    const student = await Student.findById(requireObjectId(body.student, 'Student ID'));
    if (!student || student.status !== 'active' || student.course.toString() !== subject.course.toString()) {
      throw new ApiError(400, 'Student must be active and enrolled in the subject course.');
    }
    if (student.semester !== subject.semester) {
      throw new ApiError(400, 'Student and subject semesters must match.');
    }

    const mark = await Mark.create({
      ...body,
      student: student._id,
      subject: subject._id,
      enteredBy: faculty._id
    });
    return response.status(201).json({ mark });
  }
);

assessmentRouter.patch('/marks/:id', authenticate, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Mark ID');
  const mark = await Mark.findById(id);
  if (!mark) {
    throw new ApiError(404, 'Mark record not found.');
  }
  if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await facultyForRequest(request);
    await ensureFacultyOwnsSubject(faculty, mark.subject);
  } else if (request.user.role !== USER_ROLES.ADMIN) {
    throw new ApiError(403, 'You do not have permission to edit marks.');
  }

  const allowed = ['academicYear', 'assessmentName', 'marksObtained', 'maxMarks'];
  const body = request.body || {};
  for (const key of allowed) {
    if (body[key] !== undefined) {
      mark[key] = body[key];
    }
  }
  await mark.save();
  return response.json({ mark });
});

assessmentRouter.delete('/marks/:id', authenticate, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Mark ID');
  const mark = await Mark.findById(id);
  if (!mark) {
    throw new ApiError(404, 'Mark record not found.');
  }
  if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await facultyForRequest(request);
    await ensureFacultyOwnsSubject(faculty, mark.subject);
  } else if (request.user.role !== USER_ROLES.ADMIN) {
    throw new ApiError(403, 'You do not have permission to delete marks.');
  }
  await mark.deleteOne();
  return response.sendStatus(204);
});

async function scopedResultFilter(request) {
  const filter = {};
  if (request.query.course) {
    filter.course = requireObjectId(request.query.course, 'Course ID');
  }
  if (request.query.student) {
    filter.student = requireObjectId(request.query.student, 'Student ID');
  }
  if (request.user.role === USER_ROLES.STUDENT) {
    const student = await Student.findOne({ user: request.user.id });
    if (!student) {
      throw new ApiError(404, 'Student profile not found.');
    }
    if (filter.student && filter.student.toString() !== student._id.toString()) {
      throw new ApiError(403, 'You can only view your own results.');
    }
    filter.student = student._id;
    filter.status = 'published';
  } else if (request.user.role === USER_ROLES.FACULTY) {
    const faculty = await facultyForRequest(request);
    const courses = await Subject.find({ faculty: faculty._id, isActive: true }).distinct('course');
    if (filter.course && !courses.some((id) => id.toString() === filter.course.toString())) {
      throw new ApiError(403, 'You can only view results for your assigned courses.');
    }
    if (!filter.course) {
      filter.course = { $in: courses };
    }
  }
  return filter;
}

assessmentRouter.get('/results', authenticate, async (request, response) => {
  const filter = await scopedResultFilter(request);
  const { page, limit, skip } = pagination(request);
  const [items, total] = await Promise.all([
    Result.find(filter)
      .populate('student', 'name rollNumber')
      .populate('course', 'name code')
      .sort({ academicYear: -1, semester: 1 })
      .skip(skip)
      .limit(limit),
    Result.countDocuments(filter)
  ]);
  return response.json({
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
});

assessmentRouter.get('/results/:id', authenticate, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Result ID');
  const filter = await scopedResultFilter(request);
  const result = await Result.findOne({ _id: id, ...filter })
    .populate('student', 'name rollNumber')
    .populate('course', 'name code');
  if (!result) {
    throw new ApiError(404, 'Result not found.');
  }
  return response.json({ result });
});

assessmentRouter.post('/results/generate', ...adminOnly, async (request, response) => {
  const { course: courseId, semester, academicYear } = request.body || {};
  const course = await Course.findById(requireObjectId(courseId, 'Course ID'));
  if (!course || !course.isActive) {
    throw new ApiError(404, 'Active course not found.');
  }
  if (!Number.isInteger(semester) || semester < 1 || semester > course.durationSemesters) {
    throw new ApiError(400, 'Semester must be within the course duration.');
  }
  if (typeof academicYear !== 'string' || !/^\d{4}-\d{4}$/.test(academicYear)) {
    throw new ApiError(400, 'Academic year must use YYYY-YYYY format.');
  }

  const subjects = await Subject.find({ course: course._id, semester, isActive: true }).distinct('_id');
  if (!subjects.length) {
    throw new ApiError(400, 'The selected course semester has no active subjects.');
  }
  const students = await Student.find({ course: course._id, semester, status: 'active' }).select('_id');
  const aggregates = await Mark.aggregate([
    {
      $match: {
        student: { $in: students.map((student) => student._id) },
        subject: { $in: subjects },
        academicYear
      }
    },
    {
      $group: {
        _id: '$student',
        totalMarks: { $sum: '$marksObtained' },
        maxMarks: { $sum: '$maxMarks' }
      }
    }
  ]);
  const publishedStudentIds = await Result.find({
    course: course._id,
    semester,
    academicYear,
    status: 'published'
  }).distinct('student');
  const publishedStudents = new Set(publishedStudentIds.map((id) => id.toString()));

  const gradeFor = (percentage) => {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
  };
  const operations = aggregates
    .filter((entry) => entry.maxMarks > 0 && !publishedStudents.has(entry._id.toString()))
    .map((entry) => {
      const percentage = (entry.totalMarks / entry.maxMarks) * 100;
      return {
        updateOne: {
          filter: {
            student: entry._id,
            course: course._id,
            semester,
            academicYear
          },
          update: {
            $set: {
              totalMarks: entry.totalMarks,
              maxMarks: entry.maxMarks,
              grade: gradeFor(percentage)
            },
            $setOnInsert: { status: 'draft' }
          },
          upsert: true
        }
      };
    });

  if (operations.length) {
    await Result.bulkWrite(operations);
  }
  const results = await Result.find({ course: course._id, semester, academicYear })
    .populate('student', 'name rollNumber')
    .populate('course', 'name code')
    .sort({ 'student.name': 1 });
  return response.status(201).json({ items: results });
});

assessmentRouter.patch('/results/:id/publish', ...adminOnly, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Result ID');
  const result = await Result.findByIdAndUpdate(id, { status: 'published' }, { new: true, runValidators: true })
    .populate('student', 'name rollNumber')
    .populate('course', 'name code');
  if (!result) {
    throw new ApiError(404, 'Result not found.');
  }
  return response.json({ result });
});

assessmentRouter.delete('/results/:id', ...adminOnly, async (request, response) => {
  const id = requireObjectId(request.params.id, 'Result ID');
  const result = await Result.findById(id);
  if (!result) {
    throw new ApiError(404, 'Result not found.');
  }
  if (result.status === 'published') {
    throw new ApiError(409, 'Published results cannot be deleted.');
  }
  await result.deleteOne();
  return response.sendStatus(204);
});

export default assessmentRouter;
