import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    maxlength: 20
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true
  },
  durationSemesters: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'Course duration must be a whole number of semesters.'
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

courseSchema.index({ department: 1, name: 1 }, { unique: true });

export default mongoose.models.Course || mongoose.model('Course', courseSchema);
