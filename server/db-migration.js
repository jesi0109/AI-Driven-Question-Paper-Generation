const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env file.");
  console.log("Please copy these values from your Supabase Dashboard -> Project Settings -> API.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function createTables() {
  console.log('Starting Supabase table creation...\\n');
  
  // Note: Unlike SQLite, Supabase uses physical PostgreSQL. Usually tables are created 
  // via the SQL Editor in the Dashboard. This script will attempt to create them via an RPC
  // or instruct the user to run the SQL themselves if an RPC is not defined.
  
  const sqlString = `
    -- Enable UUID extension
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    -- Users Table
    CREATE TABLE IF NOT EXISTS public.users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student',
        register_number TEXT,
        is_verified BOOLEAN DEFAULT FALSE,
        otp_code TEXT,
        otp_expires_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Announcements Table
    CREATE TABLE IF NOT EXISTS public.announcements (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        teacher_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT,
        date TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Notes/Materials Table
    CREATE TABLE IF NOT EXISTS public.notes (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        teacher_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        subject TEXT NOT NULL,
        unit TEXT NOT NULL,
        chapter TEXT,
        syllabus_content TEXT,
        file_url TEXT,
        file_name TEXT,
        file_type TEXT,
        extracted_text TEXT,
        keywords JSONB DEFAULT '[]'::jsonb,
        concepts JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Question Papers Table
    CREATE TABLE IF NOT EXISTS public.question_papers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        teacher_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        subject TEXT NOT NULL,
        subject_code TEXT,
        college_name TEXT,
        department TEXT,
        duration TEXT,
        total_marks INTEGER NOT NULL,
        paper_data JSONB NOT NULL,
        answer_key JSONB,
        academic_year TEXT,
        semester TEXT,
        paper_type TEXT,
        selected_units JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- YouTube Lectures Table
    CREATE TABLE IF NOT EXISTS public.youtube_lectures (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        teacher_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        subject TEXT NOT NULL,
        unit TEXT NOT NULL,
        lecture_title TEXT NOT NULL,
        youtube_url TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  console.log("=========================================");
  console.log("IMPORTANT! ACTION REQUIRED IN SUPABASE!");
  console.log("=========================================\\n");
  console.log("Since Supabase doesn't easily allow creating tables freely via the Javascript client without raw SQL functions enabled,");
  console.log("The easiest way to set up your database is to copy/paste the following SQL script into your Supabase Dashboard:");
  console.log("\\n1. Go to your Supabase Dashboard for your project.");
  console.log("2. Click on 'SQL Editor' in the left menu.");
  console.log("3. Create a New Query, completely empty it, and paste this in:\\n");
  console.log(sqlString);
  console.log("\\n4. Click 'Run' to create the tables natively.");
  
  // Storage bucket instruction
  console.log("\\n5. Go to 'Storage' in the left menu.");
  console.log("6. Click 'New Bucket', name it 'uploads', and make sure 'Public' is checked.");
}

createTables();
