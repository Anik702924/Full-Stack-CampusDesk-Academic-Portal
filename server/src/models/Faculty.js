import mongoose from 'mongoose';

const facultySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: undefined,
    unique: true,
    sparse: true
  },
  employeeId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    maxlength: 40
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 160
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254
  },
  phone: {
    type: String,
    trim: true,
    maxlength: 30
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true
  },
  designation: {
    type: String,
    trim: true,
    maxlength: 120
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

facultySchema.index({ department: 1 });

export default mongoose.models.Faculty || mongoose.model('Faculty', facultySchema);
