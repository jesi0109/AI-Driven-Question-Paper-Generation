import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

const initDb = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table
      db.run(`CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        is_verified INTEGER DEFAULT 0,
        otp_code TEXT,
        otp_expires_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      // Profiles table
      db.run(`CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        register_number TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      // User roles table
      db.run(`CREATE TABLE IF NOT EXISTS user_roles (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
        UNIQUE (user_id, role)
      )`);

      // Notes table
      db.run(`CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        teacher_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        subject TEXT NOT NULL,
        unit TEXT NOT NULL,
        chapter TEXT,
        syllabus_content TEXT,
        file_url TEXT,
        file_name TEXT,
        file_type TEXT,
        extracted_text TEXT,
        keywords TEXT,
        concepts TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      // YouTube lectures table
      db.run(`CREATE TABLE IF NOT EXISTS youtube_lectures (
        id TEXT PRIMARY KEY,
        teacher_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        subject TEXT NOT NULL,
        unit TEXT NOT NULL,
        lecture_title TEXT NOT NULL,
        youtube_url TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      // Question papers table
      db.run(`CREATE TABLE IF NOT EXISTS question_papers (
        id TEXT PRIMARY KEY,
        teacher_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        paper_type TEXT NOT NULL CHECK (paper_type IN ('unit', 'model')),
        subject TEXT NOT NULL,
        subject_code TEXT,
        selected_units TEXT,
        college_name TEXT,
        department TEXT,
        duration TEXT DEFAULT '3 Hours',
        max_marks INTEGER,
        paper_data TEXT NOT NULL,
        answer_key TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      // Announcements table
      db.run(`CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        teacher_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        category TEXT DEFAULT 'general',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      // Chat messages table
      db.run(`CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  });
};

export { db, initDb };
