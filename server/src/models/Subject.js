import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 160
  },
  code: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
    maxlength: 30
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
  credits: {
    type: Number,
    min: 0,
    validate: {
      validator: Number.isFinite,
      message: 'Credits must be a valid number.'
    }
  },
  faculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty',
    default: undefined
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

subjectSchema.index({ course: 1, semester: 1, code: 1 }, { unique: true });
subjectSchema.index({ faculty: 1, course: 1 });

export default mongoose.models.Subject || mongoose.model('Subject', subjectSchema);
