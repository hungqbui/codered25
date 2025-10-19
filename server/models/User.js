import mongoose from 'mongoose';
import { randomUUID } from 'crypto';

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    match: [/.+@.+\..+/, 'Please enter a valid email address'],
  },
  password: {
    type: String,
    required: true,
  },
}, {
  timestamps: true,
});

// Index for faster queries
userSchema.index({ userId: 1 });
userSchema.index({ email: 1 });

const User = mongoose.model('User', userSchema);

export default User;