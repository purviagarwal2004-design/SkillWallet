import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_SKILLS = new Set([
  'Java',
  'UI/UX',
  'Photography',
  'Python',
  'Media Editing',
  '3D Design',
]);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Audio TTS requires v1beta endpoint
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MODEL_NAME = 'gemini-helium';
const TTS_MODEL_NAME = 'gemini-3.8-flash-lite-tts';

// Small bounded in-memory cache for repeated guide phrases (max 24 entries)
const voiceCache = new Map<string, string>();

function ensureAiConfigured(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Gemini AI is not configured yet. Please check your GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeSkillList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && ALLOWED_SKILLS.has(item))
    .slice(0, 6);
}

function mapAiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('API_KEY_INVALID') || raw.includes('400')) {
    return {
      status: 502,
      message: 'Please verify your Gemini API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment and try again.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Access to Gemini API was denied. Please check your API key in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach the AI service right now. Please try again shortly.',
  };
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    aiReady: Boolean(process.env.GEMINI_API_KEY),
    model: MODEL_NAME,
  });
});

// 1. AI Peer Match Advisor
app.post('/api/ai/match-advisor', async (req: Request, res: Response) => {
  if (!ensureAiConfigured(res)) return;

  const teachingSkills = sanitizeSkillList(req.body?.teachingSkills);
  const learningGoals = sanitizeSkillList(req.body?.learningGoals);
  const goalNote = clampString(req.body?.goalNote, 400);
  const rawCourses = Array.isArray(req.body?.courses) ? req.body.courses.slice(0, 15) : [];

  if (teachingSkills.length === 0 && learningGoals.length === 0 && !goalNote) {
    res.status(400).json({ error: 'Select at least one teaching skill, learning goal, or note.' });
    return;
  }

  const catalogBrief = rawCourses
    .map((c: Record<string, unknown>) => ({
      title: clampString(c?.title, 100),
      category: clampString(c?.category, 30),
      seekingSkill: clampString(c?.seekingSkill, 30),
      peerName: clampString(c?.peerName, 60),
      credits: typeof c?.credits === 'number' ? c.credits : 0,
    }))
    .filter((c: { title: string }) => c.title.length > 0);

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are the SkillSwap Campus Peer Match Advisor. Give concise, encouraging, practical recommendations for student peer-to-peer skill swaps using only the provided catalog. Never invent unlisted peers. Return crisp JSON.',
      input: JSON.stringify({
        studentTeachingSkills: teachingSkills,
        studentLearningGoals: learningGoals,
        personalGoalNote: goalNote || 'Looking for balanced peer exchange.',
        availablePeerWorkshops: catalogBrief,
      }),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string', description: 'Short 6-10 word summary headline.' },
            summary: { type: 'string', description: 'Two concise sentences advising the student.' },
            topMatchTitle: { type: 'string', description: 'Exact title from the provided list.' },
            topMatchPeer: { type: 'string', description: 'Exact peerName from the provided list.' },
            rationale: { type: 'string', description: 'Why this swap is mutually valuable.' },
            actionSteps: {
              type: 'array',
              items: { type: 'string' },
              description: '3 concrete next steps for a 2-week peer exchange.',
            },
          },
          required: ['headline', 'summary', 'topMatchTitle', 'topMatchPeer', 'rationale', 'actionSteps'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('AI match-advisor error:', err);
    const mapped = mapAiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 2. AI Workshop Syllabus Generator (for Offer a Skill modal)
app.post('/api/ai/syllabus-draft', async (req: Request, res: Response) => {
  if (!ensureAiConfigured(res)) return;

  const title = clampString(req.body?.title, 120);
  const category = clampString(req.body?.category, 30);
  const level = clampString(req.body?.level, 30) || 'Beginner';

  if (title.length < 3 || !ALLOWED_SKILLS.has(category)) {
    res.status(400).json({ error: 'Provide a workshop title (3+ chars) and valid skill category.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You help university students design practical peer-led micro-workshops. Write approachable, assignment-grounded descriptions and exactly 3 structured modules.',
      input: `Draft a peer workshop syllabus for title: "${title}", category: ${category}, level: ${level}.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            description: { type: 'string', description: 'Concise 2-sentence workshop overview (max 300 chars).' },
            outcome: { type: 'string', description: 'One tangible deliverable students leave with (max 160 chars).' },
            modules: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  duration: { type: 'string' },
                  summary: { type: 'string' },
                },
                required: ['title', 'duration', 'summary'],
              },
            },
          },
          required: ['description', 'outcome', 'modules'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('AI syllabus-draft error:', err);
    const mapped = mapAiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 3. AI Swap Pitch Writer (for Course Detail modal)
app.post('/api/ai/swap-pitch', async (req: Request, res: Response) => {
  if (!ensureAiConfigured(res)) return;

  const peerName = clampString(req.body?.peerName, 80);
  const courseTitle = clampString(req.body?.courseTitle, 120);
  const offeredSkill = clampString(req.body?.offeredSkill, 30);
  const requestedSkill = clampString(req.body?.requestedSkill, 30);

  if (!peerName || !courseTitle || !ALLOWED_SKILLS.has(offeredSkill) || !ALLOWED_SKILLS.has(requestedSkill)) {
    res.status(400).json({ error: 'Invalid swap pitch details.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'Write a warm, natural, 2-sentence message from one college student to another proposing a peer skill swap. Keep it friendly, specific, and under 380 characters. No emojis or subject lines.',
      input: `I want to message ${peerName} about their workshop "${courseTitle}" (${requestedSkill}). In return I can teach ${offeredSkill}.`,
    });

    res.json({ message: (interaction.output_text || '').trim().slice(0, 500) });
  } catch (err) {
    console.error('AI swap-pitch error:', err);
    const mapped = mapAiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 4. AI Peer Study Coach (interactive mentor tab)
app.post('/api/ai/study-coach', async (req: Request, res: Response) => {
  if (!ensureAiConfigured(res)) return;

  const question = clampString(req.body?.question, 500);
  const focusSkill = clampString(req.body?.focusSkill, 40) || 'General';
  const enrolledTitles = Array.isArray(req.body?.enrolledTitles)
    ? req.body.enrolledTitles.map((t: unknown) => clampString(t, 100)).filter(Boolean).slice(0, 6)
    : [];

  if (question.length < 3) {
    res.status(400).json({ error: 'Please enter a question (at least 3 characters).' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are the SkillSwap AI Study Coach — a clear, supportive peer mentor for university students learning Java, UI/UX, Photography, Python, Media Editing, and 3D Design. Respond in concise, scannable plain paragraphs and bullet points (max 220 words). No code fences unless specifically asked for a short snippet.',
      input: `Focus skill: ${focusSkill}\nActive courses: ${enrolledTitles.join(', ') || 'None yet'}\nStudent question: ${question}`,
    });

    res.json({ reply: (interaction.output_text || '').trim() });
  } catch (err) {
    console.error('AI study-coach error:', err);
    const mapped = mapAiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 5. AI Study Time Analytics Advisor
app.post('/api/ai/study-analytics', async (req: Request, res: Response) => {
  if (!ensureAiConfigured(res)) return;

  const totalMinutes =
    typeof req.body?.totalMinutes === 'number' && Number.isFinite(req.body.totalMinutes)
      ? Math.max(0, Math.min(10000, Math.round(req.body.totalMinutes)))
      : 0;
  const activeStreak =
    typeof req.body?.activeStreak === 'number' && Number.isFinite(req.body.activeStreak)
      ? Math.max(0, Math.min(365, Math.round(req.body.activeStreak)))
      : 0;
  const dailyMinutes =
    req.body?.dailyMinutes && typeof req.body.dailyMinutes === 'object'
      ? req.body.dailyMinutes
      : {};
  const skillMinutes =
    req.body?.skillMinutes && typeof req.body.skillMinutes === 'object'
      ? req.body.skillMinutes
      : {};
  const learningGoals = sanitizeSkillList(req.body?.learningGoals);

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are a warm, practical university study habit coach for SkillSwap. Analyze the student study-time distribution honestly from the numbers provided. Return concise structured JSON.',
      input: JSON.stringify({
        totalWeeklyMinutes: totalMinutes,
        activeStreakDays: activeStreak,
        minutesByWeekday: dailyMinutes,
        minutesBySkill: skillMinutes,
        declaredLearningGoals: learningGoals,
      }),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string', description: 'Short encouraging 5-8 word headline.' },
            focusSummary: { type: 'string', description: '2 crisp sentences analyzing weekly pacing.' },
            strongestHabit: { type: 'string', description: '1 clear positive observation from the numbers.' },
            balanceTip: { type: 'string', description: '1 actionable tip to balance under-studied goals.' },
            nextSession: {
              type: 'object',
              properties: {
                skill: { type: 'string' },
                durationMinutes: { type: 'number' },
                goal: { type: 'string' },
              },
              required: ['skill', 'durationMinutes', 'goal'],
            },
          },
          required: ['headline', 'focusSummary', 'strongestHabit', 'balanceTip', 'nextSession'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('AI study-analytics error:', err);
    const mapped = mapAiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 6. Mira Neural Voice TTS (Gemini 3.8 Flash Lite TTS)
app.post('/api/ai/mira-voice', async (req: Request, res: Response) => {
  if (!ensureAiConfigured(res)) return;

  const text = clampString(req.body?.text, 520);
  if (text.length < 2) {
    res.status(400).json({ error: 'Provide text for Mira to speak.' });
    return;
  }

  const cached = voiceCache.get(text);
  if (cached) {
    res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
    return;
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: TTS_MODEL_NAME,
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Warm, cheerful, friendly young student guide speaking clearly and kindly to learners',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: 'Zephyr',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Voice generator returned empty audio.' });
      return;
    }

    if (voiceCache.size >= 24) {
      const oldestKey = voiceCache.keys().next().value;
      if (oldestKey) voiceCache.delete(oldestKey);
    }
    voiceCache.set(text, audio.data);

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      cached: false,
    });
  } catch (err) {
    console.error('AI mira-voice error:', err);
    const mapped = mapAiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 7. AI Skill Challenge Quiz Generator
app.post('/api/ai/quiz-generator', async (req: Request, res: Response) => {
  if (!ensureAiConfigured(res)) return;

  const skill = clampString(req.body?.skill, 40);
  const difficulty = clampString(req.body?.difficulty, 20) || 'Beginner';

  if (!ALLOWED_SKILLS.has(skill)) {
    res.status(400).json({ error: 'Please pick a valid SkillSwap topic.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You create fun, accurate, engaging 4-question multiple-choice quizzes for university students practicing practical skills. Each question has exactly 4 concise options, a 0-based correctIndex, and a crisp 1-sentence explanation.',
      input: `Create a 4-question ${difficulty} quiz on ${skill}.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  prompt: { type: 'string' },
                  options: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  correctIndex: { type: 'number' },
                  explanation: { type: 'string' },
                },
                required: ['prompt', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['title', 'questions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('AI quiz-generator error:', err);
    const mapped = mapAiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillSwap server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkillSwap server:', err);
  process.exit(1);
});
