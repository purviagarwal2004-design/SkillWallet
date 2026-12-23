import { CourseModule, PeerCourse, SkillCategory, SkillLevel } from '../types/skillswap';

export interface MatchAdvisorResult {
  headline: string;
  summary: string;
  topMatchTitle: string;
  topMatchPeer: string;
  rationale: string;
  actionSteps: string[];
}

export interface SyllabusDraftResult {
  description: string;
  outcome: string;
  modules: Omit<CourseModule, 'id'>[];
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : 'AI request failed. Please try again.');
  }
  return data as T;
}

export async function requestMatchAdvice(params: {
  teachingSkills: SkillCategory[];
  learningGoals: SkillCategory[];
  goalNote: string;
  courses: PeerCourse[];
}): Promise<MatchAdvisorResult> {
  return postJson<MatchAdvisorResult>('/api/ai/match-advisor', {
    teachingSkills: params.teachingSkills,
    learningGoals: params.learningGoals,
    goalNote: params.goalNote,
    courses: params.courses.map((c) => ({
      title: c.title,
      category: c.category,
      seekingSkill: c.seekingSkill,
      peerName: c.peerName,
      credits: c.credits,
    })),
  });
}

export async function requestSyllabusDraft(params: {
  title: string;
  category: SkillCategory;
  level: SkillLevel;
}): Promise<SyllabusDraftResult> {
  return postJson<SyllabusDraftResult>('/api/ai/syllabus-draft', params);
}

export async function requestSwapPitch(params: {
  peerName: string;
  courseTitle: string;
  offeredSkill: SkillCategory;
  requestedSkill: SkillCategory;
}): Promise<{ message: string }> {
  return postJson<{ message: string }>('/api/ai/swap-pitch', params);
}

export async function requestStudyCoach(params: {
  question: string;
  focusSkill: string;
  enrolledTitles: string[];
}): Promise<{ reply: string }> {
  return postJson<{ reply: string }>('/api/ai/study-coach', params);
}

export interface StudyAnalyticsResult {
  headline: string;
  focusSummary: string;
  strongestHabit: string;
  balanceTip: string;
  nextSession: {
    skill: string;
    durationMinutes: number;
    goal: string;
  };
}

export async function requestStudyAnalytics(params: {
  totalMinutes: number;
  activeStreak: number;
  dailyMinutes: Record<string, number>;
  skillMinutes: Record<string, number>;
  learningGoals: SkillCategory[];
}): Promise<StudyAnalyticsResult> {
  return postJson<StudyAnalyticsResult>('/api/ai/study-analytics', params);
}

const clientVoiceCache = new Map<string, string>();

export async function requestMiraVoice(text: string): Promise<{ audioUrl: string }> {
  const trimmed = text.trim().slice(0, 520);
  const existing = clientVoiceCache.get(trimmed);
  if (existing) {
    return { audioUrl: existing };
  }
  const res = await postJson<{ audioBase64: string; mimeType?: string }>('/api/ai/mira-voice', {
    text: trimmed,
  });
  const mime = res.mimeType || 'audio/wav';
  const audioUrl = `data:${mime};base64,${res.audioBase64}`;
  if (clientVoiceCache.size >= 20) {
    const first = clientVoiceCache.keys().next().value;
    if (first) clientVoiceCache.delete(first);
  }
  clientVoiceCache.set(trimmed, audioUrl);
  return { audioUrl };
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GeneratedQuiz {
  title: string;
  questions: QuizQuestion[];
}

export async function requestSkillQuiz(params: {
  skill: SkillCategory;
  difficulty: 'Beginner' | 'Intermediate' | 'Applied';
}): Promise<GeneratedQuiz> {
  return postJson<GeneratedQuiz>('/api/ai/quiz-generator', params);
}
