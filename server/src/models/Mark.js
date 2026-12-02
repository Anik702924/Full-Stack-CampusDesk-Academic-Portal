import mongoose from 'mongoose';

const markSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  academicYear: {
    type: String,
    required: true,
    match: [/^\d{4}-\d{4}$/, 'Academic year must use the YYYY-YYYY format.']
  },
  assessmentName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  marksObtained: {
    type: Number,
    required: true,
    min: 0
  },
  maxMarks: {
    type: Number,
    required: true,
    min: [0.01, 'Maximum marks must be greater than zero.']
  },
  enteredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty',
    required: true
  }
}, { timestamps: true });

markSchema.pre('validate', function validateMarkRange() {
  if (this.marksObtained > this.maxMarks) {
    this.invalidate('marksObtained', 'Marks obtained cannot exceed maximum marks.');
  }
});

markSchema.index(
  { student: 1, subject: 1, academicYear: 1, assessmentName: 1 },
  { unique: true }
);

export default mongoose.models.Mark || mongoose.model('Mark', markSchema);
