import mongoose from 'mongoose';
import { hashPassword } from '../services/passwordService.js';
import { config } from './env.js';
import User from '../models/User.js';
import ForumPost from '../models/ForumPost.js';
import MoodNote from '../models/MoodNote.js';

const starterPosts = [
  {
    pseudonym: '@CalmKoala',
    authorRole: 'patient',
    category: 'Anxiety',
    title: 'Feeling overwhelmed before final exams',
    content: 'I cannot stop thinking about finals. It is 3 AM and my mind is racing. Anyone else feel this way?',
    status: 'published',
    replies: [
      {
        pseudonym: 'Dr. Elena Vance',
        authorRole: 'doctor',
        authorDoctorVerified: true,
        text: 'What you are experiencing is an acute stress response. Try box breathing (4s inhale, 4s hold, 4s exhale) and break tomorrow into two 45-minute study blocks.',
      },
    ],
  },
  {
    pseudonym: 'Dr. Marcus Chen',
    authorRole: 'doctor',
    authorDoctorVerified: true,
    category: 'Academic Stress',
    title: '5-minute grounding routine between thesis drafts',
    content: 'When perfectionism freezes your screen, step away, drink cool water, write three imperfect sentences, and protect your sleep window.',
    status: 'published',
    replies: [],
  },
  {
    pseudonym: '@QuietStorm',
    authorRole: 'patient',
    category: 'Family Issues',
    title: 'Pressure from parents about my major',
    content: 'They want me in engineering, but my heart is completely in visual design.',
    status: 'published',
    replies: [],
  },
];

async function ensureFixedAdmin() {
  const existing = await User.findOne({ email: config.adminEmail });
  const passwordHash = await hashPassword(config.adminPassword);

  if (!existing) {
    await User.create({
      pseudonym: config.adminPseudonym,
      fullName: 'Platform Administrator',
      email: config.adminEmail,
      passwordHash,
      role: 'admin',
      isVerified: true,
      twoFactorEnabled: true,
    });
    console.log(`[Admin] Seeded fixed admin account: ${config.adminEmail}`);
    return;
  }

  if (existing.role !== 'admin') {
    existing.role = 'admin';
    existing.isVerified = true;
    existing.twoFactorEnabled = true;
    await existing.save();
  }
}

async function seedVerifiedDoctors() {
  const doctorCount = await User.countDocuments({ role: 'doctor' });
  if (doctorCount > 0) return;

  const passwordHash = await hashPassword('DoctorDemo123!');
  await User.insertMany([
    {
      pseudonym: '@DrElenaVance',
      fullName: 'Dr. Elena Vance',
      email: 'elena.vance@silentsupport.demo',
      passwordHash,
      role: 'doctor',
      isVerified: true,
      isDoctorVerified: true,
      doctorVerificationStatus: 'approved',
      specialization: 'Clinical Psychologist & Anxiety Care',
      licenseNumber: 'PSY-44821',
      bio: '8+ years supporting university students through exam anxiety, panic episodes, and burnout recovery.',
      sessionFee: 25,
      verifiedAt: new Date(),
      twoFactorEnabled: true,
    },
    {
      pseudonym: '@DrMarcusChen',
      fullName: 'Dr. Marcus Chen',
      email: 'marcus.chen@silentsupport.demo',
      passwordHash,
      role: 'doctor',
      isVerified: true,
      isDoctorVerified: true,
      doctorVerificationStatus: 'approved',
      specialization: 'CBT Therapist & Academic Stress Counselor',
      licenseNumber: 'CBT-90314',
      bio: 'Specializes in cognitive behavioral techniques, sleep hygiene, and navigating major life transitions.',
      sessionFee: 30,
      verifiedAt: new Date(),
      twoFactorEnabled: true,
    },
  ]);
  console.log('[Seed] Added verified doctor profiles.');
}

async function seedStarterPosts() {
  const count = await ForumPost.countDocuments();
  if (count === 0) {
    await ForumPost.insertMany(starterPosts);
    console.log('[Seed] Added starter community forum posts.');
  }
}

async function seedDoctorMoodNotes() {
  const count = await MoodNote.countDocuments();
  if (count > 0) return;

  const doctors = await User.find({ role: 'doctor', isDoctorVerified: true }).limit(2).lean();
  if (!doctors.length) return;

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await MoodNote.insertMany(
    doctors.map((doc, idx) => ({
      userId: doc._id,
      pseudonym: doc.fullName || doc.pseudonym,
      authorRole: 'doctor',
      authorDoctorVerified: true,
      moodEmoji: idx === 0 ? '🌿' : '☕',
      mood: idx === 0 ? 'Calm' : 'Supportive',
      note:
        idx === 0
          ? 'Inhale 4s, exhale 6s. Your best today is enough.'
          : 'Late-night studying? Take a 5-min water & stretch break!',
      value: 5,
      expiresAt,
    }))
  );
  console.log('[Seed] Added starter 24h doctor wellness notes.');
}

export async function connectDatabase() {
  await mongoose.connect(config.mongoUri);
  console.log('[MongoDB] Connected successfully');
  await ensureFixedAdmin();
  await seedVerifiedDoctors();
  await seedStarterPosts();
  await seedDoctorMoodNotes();
}
