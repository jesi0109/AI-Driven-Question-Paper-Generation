import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import * as dotenv from 'dotenv';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';


dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'edugenius_secret_key_123';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(supabaseUrl || 'https://placeholder.supabase.co', supabaseKey || 'placeholder');


// Memory storage for uploading directly to Supabase instead of local disk
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Auth Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized: No token provided' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Forbidden: Invalid token' });
    req.user = user;
    next();
  });
};

// Health check for warm-up pings
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Auth Routes (Flattened to single 'users' table native to Postgres)
app.post('/api/signup', async (req, res) => {
  const { email, password, fullName, role, registerNumber } = req.body;
  const hashedPassword = await bcrypt.hash(password, 8);
  const userId = uuidv4();
  
  const { data, error } = await supabase
    .from('users')
    .insert([{
      id: userId,
      email,
      password: hashedPassword,
      full_name: fullName,
      role,
      register_number: registerNumber,
      is_verified: true
    }]);

  if (error) {
    if (error.code === '23505') return res.status(400).json({ error: 'Email already exists' });
    return res.status(500).json({ error: error.message });
  }

  res.json({ message: 'Account created successfully! You can now log in.' });
});


app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();

  if (error || !user) return res.status(400).json({ error: 'Invalid credentials' });


  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET);
  res.json({ token, user: { id: user.id, email: user.email, role: user.role, full_name: user.full_name } });
});

app.get('/api/me', authenticateToken, async (req, res) => {
  const { data: user, error } = await supabase
    .from('users')
    .select('id, email, full_name, register_number, role')
    .eq('id', req.user.id)
    .single();

  if (error || !user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// Announcements API
app.get('/api/announcements', authenticateToken, async (req, res) => {
  const { data, error } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/announcements', authenticateToken, async (req, res) => {
  const { title, content, category } = req.body;
  if (req.user.role !== 'teacher') return res.sendStatus(403);

  const { data, error } = await supabase
    .from('announcements')
    .insert([{ teacher_id: req.user.id, title, description: content, date: new Date().toISOString().split('T')[0] }])
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.delete('/api/announcements/:id', authenticateToken, async (req, res) => {
  if (req.user.role !== 'teacher') return res.sendStatus(403);
  const { error } = await supabase
    .from('announcements')
    .delete()
    .eq('id', req.params.id)
    .eq('teacher_id', req.user.id);
    
  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: 'Deleted' });
});

// Question Papers API
app.get('/api/papers', authenticateToken, async (req, res) => {
  const { data, error } = await supabase
    .from('question_papers')
    .select('*')
    .eq('teacher_id', req.user.id)
    .order('created_at', { ascending: false });
    
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/papers', authenticateToken, async (req, res) => {
  const { 
    paper_type, 
    subject, 
    subject_code, 
    selected_units, 
    college_name, 
    department, 
    duration, 
    max_marks, 
    paper_data, 
    answer_key, 
    academic_year, 
    semester 
  } = req.body;
  
  const { data, error } = await supabase
    .from('question_papers')
    .insert([{
      teacher_id: req.user.id,
      paper_type, 
      subject,
      subject_code,
      college_name,
      department,
      selected_units,
      duration,
      total_marks: max_marks,
      paper_data, 
      answer_key,
      academic_year,
      semester
    }])
    .select()
    .single();

  if (error) {
    console.error('Error saving paper:', error);
    return res.status(500).json({ error: error.message });
  }
  res.json({ id: data.id, message: 'Paper saved' });
});

app.delete('/api/papers/:id', authenticateToken, async (req, res) => {
  const { error } = await supabase
    .from('question_papers')
    .delete()
    .eq('id', req.params.id)
    .eq('teacher_id', req.user.id);
    
  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: 'Deleted' });
});

// Notes API
app.get('/api/notes', authenticateToken, async (req, res) => {
  let query = supabase.from('notes').select('*').order('created_at', { ascending: false });
  if (req.user.role === 'teacher') {
    query = query.eq('teacher_id', req.user.id);
  }
  
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/notes', authenticateToken, upload.single('file'), async (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Forbidden: Only teachers can upload notes' });

  // Reject files larger than 10MB early
  if (req.file && req.file.size > 10 * 1024 * 1024) {
    return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
  }

  let { subject, unit, chapter, syllabus_content, keywords, concepts } = req.body;
  if (typeof keywords === 'string') keywords = JSON.parse(keywords || '[]');
  if (typeof concepts === 'string') concepts = JSON.parse(concepts || '[]');

  let file_url = null;
  const file_name = req.file ? req.file.originalname : null;
  const file_type = req.file ? req.file.mimetype : null;

  // Upload to Supabase Storage if file exists
  if (req.file) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const safeFileName = uniqueSuffix + '-' + req.file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('uploads')
      .upload(safeFileName, req.file.buffer, {
        contentType: req.file.mimetype
      });

    if (uploadError) {
      return res.status(500).json({ error: 'Failed to upload file to cloud: ' + uploadError.message });
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage.from('uploads').getPublicUrl(safeFileName);
    file_url = publicUrlData.publicUrl;
  }

  const { data, error } = await supabase
    .from('notes')
    .insert([{
      teacher_id: req.user.id,
      subject,
      unit,
      chapter,
      syllabus_content,
      file_url,
      file_name,
      file_type,
      keywords,
      concepts
    }])
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.delete('/api/notes/:id', authenticateToken, async (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Forbidden' });
  
  // First get the note to find the file URL
  const { data: note, error: fetchError } = await supabase
    .from('notes')
    .select('file_url')
    .eq('id', req.params.id)
    .eq('teacher_id', req.user.id)
    .single();
    
  if (fetchError || !note) return res.status(404).json({ error: 'Note not found' });

  // Delete from storage if URL exists and comes from our bucket
  if (note.file_url && note.file_url.includes('/storage/v1/object/public/uploads/')) {
    const fileName = note.file_url.split('/').pop();
    if (fileName) {
      await supabase.storage.from('uploads').remove([fileName]);
    }
  }

  // Delete DB record
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', req.params.id)
    .eq('teacher_id', req.user.id);
    
  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: 'Deleted' });
});

// YouTube Lectures API
app.get('/api/youtube-lectures', authenticateToken, async (req, res) => {
  let query = supabase.from('youtube_lectures').select('*').order('created_at', { ascending: false });
  if (req.user.role === 'teacher') {
    query = query.eq('teacher_id', req.user.id);
  }
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/youtube-lectures', authenticateToken, async (req, res) => {
  if (req.user.role !== 'teacher') return res.sendStatus(403);
  const { subject, unit, lecture_title, youtube_url } = req.body;
  
  const { data, error } = await supabase
    .from('youtube_lectures')
    .insert([{ teacher_id: req.user.id, subject, unit, lecture_title, youtube_url }])
    .select()
    .single();
    
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id, message: 'Lecture saved' });
});

app.delete('/api/youtube-lectures/:id', authenticateToken, async (req, res) => {
  if (req.user.role !== 'teacher') return res.sendStatus(403);
  const { error } = await supabase
    .from('youtube_lectures')
    .delete()
    .eq('id', req.params.id)
    .eq('teacher_id', req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: 'Deleted' });
});

// AI Generation Logic
app.post('/api/generate-questions', authenticateToken, async (req, res) => {
  const { prompt, type, history } = req.body;
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

  if (!GEMINI_API_KEY) {
    console.error('ERROR: GEMINI_API_KEY is missing from environment variables.');
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in .env file' });
  }

  console.log(`[AI] Request type: ${type}. Prompt length: ${prompt?.length || 0}`);

  try {
    let systemPrompt = "";
    if (type === "generate") {
      systemPrompt = "You are an expert academic exam paper generator. Generate questions strictly from the provided syllabus content. Return ONLY valid JSON as specified. No markdown, no code blocks, just pure JSON.";
    } else if (type === "answer") {
      systemPrompt = "You are an expert academic answer key generator. Provide structured, accurate, exam-oriented answers. Return ONLY valid JSON as specified. No markdown, no code blocks, just pure JSON.";
    } else {
      systemPrompt = "You are a helpful AI academic assistant. You help students with their studies, explain concepts clearly, and assist teachers with exam preparation. Be concise and accurate.";
    }

    let messages = [];
    if (type === "chat" && history) {
      messages = history;
    } else {
      messages = [{ role: "user", content: prompt }];
    }

    const contents = messages.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));
    console.log(`[AI] Calling Gemini API...`);

    console.log(`[AI] Calling gemini-2.0-flash...`);
    const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2048,
          responseMimeType: (type === "generate" || type === "answer") ? "application/json" : undefined,
        }
      }),
    });

    if (!aiResponse.ok) {
      const text = await aiResponse.text();
      console.error(`[AI] Gemini Error: ${aiResponse.status}`);
      return res.status(aiResponse.status).json({ error: `AI Provider Error: ${text.substring(0, 200)}...` });
    }

    const data = await aiResponse.json();
    let result = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    console.log(`[AI] Response received. Length: ${result.length}`);

    if (type === "generate" || type === "answer") {
      // Clean JSON markers and find the actual JSON block
      let cleanedResult = result.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      
      const firstBrace = cleanedResult.indexOf('{');
      const lastBrace = cleanedResult.lastIndexOf('}');
      
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        cleanedResult = cleanedResult.substring(firstBrace, lastBrace + 1);
      }

      try {
        const parsed = JSON.parse(cleanedResult);
        return res.json({ result: parsed });
      } catch (parseError) {
        console.warn(`[AI] Failed to parse JSON result. Result preview: ${cleanedResult.substring(0, 50)}`);
        return res.json({ result });
      }
    }

    res.json({ result });
  } catch (err) {
    console.error(`[AI] Unexpected Server Error:`, err);
    res.status(500).json({ error: 'Internal Server Error: ' + err.message });
  }
});

// Media OCR Extraction Endpoint
app.post('/api/extract-text', authenticateToken, async (req, res) => {
  const { base64, mimeType } = req.body;
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

  if (!GEMINI_API_KEY) return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });

  try {
    const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: "Extract ALL question paper text from this document. List every question with its number, marks, and full text. Be complete and accurate. Return ONLY the text content." },
            { inlineData: { mimeType, data: base64 } }
          ]
        }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 2048 }
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      return res.status(aiResponse.status).json({ error: `OCR Failed: ${errText}` });
    }

    const data = await aiResponse.json();
    const result = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Basic chat route removed to align with stateless Supabase AI unless chat history table explicitly required.

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  if (!supabaseUrl) {
    console.log("WAITING ON SUPABASE CONNECTION: Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY within .env");
  } else {
    console.log("Backend connected to Supabase API.");
  }
});
