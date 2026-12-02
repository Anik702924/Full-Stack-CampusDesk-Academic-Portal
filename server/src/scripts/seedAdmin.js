import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import { USER_ROLES } from '../config/auth.js';
import User from '../models/User.js';
import { hashPassword } from '../utils/passwords.js';

async function seedInitialAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in the current shell before seeding.');
  }

  await connectDatabase();

  if (await User.exists({ role: USER_ROLES.ADMIN })) {
    console.log('An admin account already exists; no account was changed.');
    return;
  }

  if (await User.exists({ email })) {
    throw new Error('A user with ADMIN_EMAIL already exists with a different role.');
  }

  const passwordHash = await hashPassword(password);
  await User.create({
    email,
    passwordHash,
    role: USER_ROLES.ADMIN
  });

  console.log('Initial admin account created.');
}

try {
  await seedInitialAdmin();
} catch (error) {
  const message = error instanceof Error ? error.message : 'Unknown error.';
  const uri = process.env.MONGODB_URI;
  const safeMessage = uri ? message.replace(uri, '[redacted MongoDB URI]') : message;
  console.error('Admin setup failed:', safeMessage);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
