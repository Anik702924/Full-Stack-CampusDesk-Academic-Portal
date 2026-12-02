import mongoose from 'mongoose';

const resultSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  semester: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'Semester must be a whole number.'
    }
  },
  academicYear: {
    type: String,
    required: true,
    match: [/^\d{4}-\d{4}$/, 'Academic year must use the YYYY-YYYY format.']
  },
  totalMarks: {
    type: Number,
    required: true,
    min: 0
  },
  maxMarks: {
    type: Number,
    required: true,
    min: [0.01, 'Maximum marks must be greater than zero.']
  },
  grade: {
    type: String,
    required: true,
    trim: true,
    maxlength: 10
  },
  status: {
    type: String,
    enum: ['draft', 'published'],
    default: 'draft'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

resultSchema.virtual('percentage').get(function getPercentage() {
  if (!this.maxMarks) {
    return 0;
  }

  return Math.round((this.totalMarks / this.maxMarks) * 10000) / 100;
});

resultSchema.pre('validate', function validateResultRange() {
  if (this.totalMarks > this.maxMarks) {
    this.invalidate('totalMarks', 'Total marks cannot exceed maximum marks.');
  }
});

resultSchema.index(
  { student: 1, course: 1, semester: 1, academicYear: 1 },
  { unique: true }
);

export default mongoose.models.Result || mongoose.model('Result', resultSchema);
