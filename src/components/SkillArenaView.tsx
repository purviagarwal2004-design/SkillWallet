import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  Lock,
  Repeat2,
  RotateCcw,
  Sparkles,
  Trophy,
  Upload,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  EnrolledCourse,
  PeerCourse,
  SkillCategory,
  SkillLevel,
  StudySession,
  SwapRequest,
  WalletTransaction,
} from '../types/skillswap';
import { SKILL_CATEGORIES } from '../data/seedData';
import { GeneratedQuiz, requestSkillQuiz } from '../services/aiService';
import { formatMinutes } from '../utils/matching';

interface SkillArenaViewProps {
  profileName: string;
  xp: number;
  streakCount: number;
  enrollments: EnrolledCourse[];
  swapRequests: SwapRequest[];
  studySessions: StudySession[];
  activeSeconds: number;
  transactions: WalletTransaction[];
  courses: PeerCourse[];
  currentUserId?: string;
  onAwardQuizReward: (params: {
    skill: SkillCategory;
    difficulty: SkillLevel;
    score: number;
    total: number;
    xpReward: number;
    creditReward: number;
  }) => void;
  onOpenAnalytics: () => void;
  embedded?: boolean;
}

const DIFFICULTIES: SkillLevel[] = ['Beginner', 'Intermediate', 'Applied'];

const DIFFICULTY_MULTIPLIER: Record<SkillLevel, number> = {
  Beginner: 1,
  Intermediate: 1.5,
  Applied: 2,
};

interface AchievementBadge {
  id: string;
  title: string;
  criteria: string;
  progressLabel: string;
  pct: number;
  unlocked: boolean;
  icon: typeof Trophy;
}

export function SkillArenaView({
  profileName,
  xp,
  streakCount,
  enrollments,
  swapRequests,
  studySessions,
  activeSeconds,
  transactions,
  courses,
  currentUserId,
  onAwardQuizReward,
  onOpenAnalytics,
  embedded = false,
}: SkillArenaViewProps) {
  const [selectedSkill, setSelectedSkill] = useState<SkillCategory>('Python');
  const [difficulty, setDifficulty] = useState<SkillLevel>('Beginner');
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  const totalStudyMinutes = useMemo(
    () =>
      studySessions.reduce((sum, s) => sum + s.durationMinutes, 0) + Math.floor(activeSeconds / 60),
    [studySessions, activeSeconds]
  );

  const completedQuizCount = useMemo(
    () => transactions.filter((t) => t.label.startsWith('Quiz Challenge:')).length,
    [transactions]
  );

  const publishedCourseCount = useMemo(
    () =>
      courses.filter(
        (c) => (currentUserId && c.ownerId === currentUserId) || c.isUserCreated
      ).length,
    [courses, currentUserId]
  );

  const badges: AchievementBadge[] = useMemo(
    () => [
      {
        id: 'first-enrollment',
        title: 'First Enrollment',
        criteria: 'Join your first peer workshop.',
        progressLabel: `${Math.min(1, enrollments.length)}/1 course`,
        pct: enrollments.length >= 1 ? 100 : 0,
        unlocked: enrollments.length >= 1,
        icon: Sparkles,
      },
      {
        id: 'streak-builder',
        title: 'Streak Builder',
        criteria: 'Maintain a 3-day active study streak.',
        progressLabel: `${Math.min(3, streakCount)}/3 days`,
        pct: Math.min(100, Math.round((streakCount / 3) * 100)),
        unlocked: streakCount >= 3,
        icon: Flame,
      },
      {
        id: 'deep-focus',
        title: 'Deep Focus',
        criteria: 'Log 60+ minutes of study time.',
        progressLabel: `${Math.min(60, totalStudyMinutes)}/60 min`,
        pct: Math.min(100, Math.round((totalStudyMinutes / 60) * 100)),
        unlocked: totalStudyMinutes >= 60,
        icon: Clock,
      },
      {
        id: 'quiz-scholar',
        title: 'Quiz Scholar',
        criteria: 'Complete an AI Skill Challenge quiz.',
        progressLabel: `${Math.min(1, completedQuizCount)}/1 quiz`,
        pct: completedQuizCount >= 1 ? 100 : 0,
        unlocked: completedQuizCount >= 1,
        icon: Award,
      },
      {
        id: 'peer-host',
        title: 'Peer Host',
        criteria: 'Publish a workshop to teach classmates.',
        progressLabel: `${Math.min(1, publishedCourseCount)}/1 workshop`,
        pct: publishedCourseCount >= 1 ? 100 : 0,
        unlocked: publishedCourseCount >= 1,
        icon: Upload,
      },
      {
        id: 'swap-initiator',
        title: 'Swap Initiator',
        criteria: 'Send a peer skill-exchange proposal.',
        progressLabel: `${Math.min(1, swapRequests.length)}/1 proposal`,
        pct: swapRequests.length >= 1 ? 100 : 0,
        unlocked: swapRequests.length >= 1,
        icon: Repeat2,
      },
    ],
    [
      enrollments.length,
      streakCount,
      totalStudyMinutes,
      completedQuizCount,
      publishedCourseCount,
      swapRequests.length,
    ]
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const handleStartQuiz = async () => {
    setQuizError(null);
    setLoadingQuiz(true);
    setQuiz(null);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setQuizFinished(false);
    setRewardClaimed(false);

    try {
      const generated = await requestSkillQuiz({ skill: selectedSkill, difficulty });
      if (!generated.questions?.length) {
        throw new Error('Quiz came back empty. Please try generating again.');
      }
      setQuiz(generated);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Unable to generate quiz right now.');
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleChooseOption = (idx: number) => {
    if (selectedOption !== null || !quiz) return;
    setSelectedOption(idx);
    setAnswers((prev) => [...prev, idx]);
  };

  const handleNextQuestion = () => {
    if (!quiz) return;
    if (currentIndex + 1 >= quiz.questions.length) {
      setQuizFinished(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
    }
  };

  const score = useMemo(() => {
    if (!quiz) return 0;
    return answers.reduce(
      (sum, ans, idx) => sum + (quiz.questions[idx]?.correctIndex === ans ? 1 : 0),
      0
    );
  }, [quiz, answers]);

  const xpReward = useMemo(() => {
    if (!quiz) return 0;
    const base = 15 + score * 10;
    return Math.round(base * DIFFICULTY_MULTIPLIER[difficulty]);
  }, [quiz, score, difficulty]);

  const creditReward = useMemo(() => {
    if (!quiz) return 0;
    return score === quiz.questions.length ? 20 : score >= 2 ? 12 : 5;
  }, [quiz, score]);

  const handleClaimReward = () => {
    if (!quiz || rewardClaimed) return;
    setRewardClaimed(true);
    onAwardQuizReward({
      skill: selectedSkill,
      difficulty,
      score,
      total: quiz.questions.length,
      xpReward,
      creditReward,
    });
  };

  const activeQuestion = quiz ? quiz.questions[currentIndex] : null;
  const firstName = profileName.split(' ')[0] || 'Student';

  return (
    <section
      className={
        embedded
          ? 'space-y-10'
          : 'panel-enter max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-12'
      }
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#DEE5E8]">
        <div className="max-w-2xl">
          {embedded ? (
            <h2 className="font-display text-[26px] sm:text-[30px] leading-[1.15] font-semibold text-[#0B1921]">
              Quizzes &amp; Achievement Badges
            </h2>
          ) : (
            <h1 className="font-display text-[32px] sm:text-[42px] leading-[1.1] font-semibold text-[#0B1921] text-balance">
              {firstName}’s Skill Hub
            </h1>
          )}
          <p className="mt-2.5 text-[15px] text-[#41525D] leading-[1.6]">
            Test your knowledge with live AI-generated 4-question challenges across campus
            disciplines. Earn learning points and bonus rupees (₹) directly into your account.
          </p>
        </div>

        <div className="grid grid-cols-3 bg-white border border-[#DEE5E8] rounded-xl divide-x divide-[#DEE5E8] self-start">
          <div className="px-4 py-3 text-center">
            <p className="text-[11px] font-medium text-[#64748B]">Quizzes</p>
            <p className="font-mono text-[20px] font-semibold tabular-nums text-[#0B1921]">
              {completedQuizCount}
            </p>
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-[11px] font-medium text-[#64748B]">Badges</p>
            <p className="font-mono text-[20px] font-semibold tabular-nums text-[#0F766E]">
              {unlockedCount}/{badges.length}
            </p>
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-[11px] font-medium text-[#64748B]">Total Pts</p>
            <p className="font-mono text-[20px] font-semibold tabular-nums text-[#92400E]">{xp}</p>
          </div>
        </div>
      </div>

      {/* Quiz Arena Main Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Generator controls */}
        <div className="lg:col-span-4 surface-elevated rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-[22px] font-semibold text-[#0B1921]">
              Configure Challenge
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Pick a skill and difficulty to generate a fresh 4-question quiz.
            </p>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-[12px] font-semibold text-[#0B1921]">Skill Discipline</legend>
            <div className="grid grid-cols-2 gap-2">
              {SKILL_CATEGORIES.map((skill) => {
                const active = selectedSkill === skill;
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => setSelectedSkill(skill)}
                    className={`px-3 py-2 text-[13px] font-medium rounded-lg border text-left transition-colors cursor-pointer min-h-[40px] ${
                      active
                        ? 'bg-[#0B1921] text-white border-[#0B1921]'
                        : 'bg-[#FAFBFD] text-[#41525D] border-[#DEE5E8] hover:border-[#0F766E]'
                    }`}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-[12px] font-semibold text-[#0B1921]">Difficulty</legend>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((level) => {
                const active = difficulty === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={`px-2.5 py-2 text-[12.5px] font-semibold rounded-lg border transition-colors cursor-pointer min-h-[40px] ${
                      active
                        ? 'bg-[#E7F6F3] text-[#0F766E] border-[#0F766E]'
                        : 'bg-white text-[#475569] border-[#DEE5E8] hover:border-[#94A3B8]'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="pt-2 border-t border-[#F1F4F7] flex items-center justify-between text-[12px] text-[#64748B]">
            <span>Reward potential</span>
            <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
              Up to +{Math.round(55 * DIFFICULTY_MULTIPLIER[difficulty])} pts · +₹20
            </span>
          </div>

          <button
            type="button"
            onClick={() => void handleStartQuiz()}
            disabled={loadingQuiz}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-[14px] font-semibold text-white bg-[#0F766E] hover:bg-[#0D5E58] disabled:opacity-60 rounded-xl transition-colors cursor-pointer min-h-[46px]"
          >
            {loadingQuiz ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating AI Quiz...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                {quiz ? 'Generate New Quiz' : 'Start AI Quiz'}
              </>
            )}
          </button>

          {quizError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[12.5px] text-[#991B1B]"
            >
              {quizError}
            </div>
          )}
        </div>

        {/* Right: Active quiz workspace */}
        <div className="lg:col-span-8">
          {!quiz && !loadingQuiz && (
            <div className="surface-elevated rounded-2xl p-8 sm:p-12 text-center space-y-5">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-[#E7F6F3] text-[#0F766E] flex items-center justify-center">
                <Trophy className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="font-display text-[26px] font-semibold text-[#0B1921]">
                  Ready to challenge yourself, {firstName}?
                </h3>
                <p className="mt-2 text-[14.5px] text-[#64748B] leading-relaxed">
                  Select <strong className="text-[#0B1921]">{selectedSkill}</strong> ({difficulty})
                  on the left and click <strong className="text-[#0B1921]">Start AI Quiz</strong> to
                  get four tailored questions with instant explanations.
                </p>
              </div>
              <div className="pt-2 grid grid-cols-3 max-w-md mx-auto gap-4 border-t border-[#F1F4F7] text-[12.5px] text-[#41525D]">
                <div>
                  <p className="font-mono font-semibold text-[#0B1921] text-[16px]">4</p>
                  <p className="text-[#64748B]">Questions</p>
                </div>
                <div>
                  <p className="font-mono font-semibold text-[#0B1921] text-[16px]">Instant</p>
                  <p className="text-[#64748B]">Explanations</p>
                </div>
                <div>
                  <p className="font-mono font-semibold text-[#0F766E] text-[16px]">₹ + Pts</p>
                  <p className="text-[#64748B]">Saved rewards</p>
                </div>
              </div>
            </div>
          )}

          {loadingQuiz && (
            <div className="surface-elevated rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-[#41525D]">
              <Loader2 className="w-7 h-7 animate-spin text-[#0F766E]" />
              <p className="font-display text-[20px] font-semibold text-[#0B1921]">
                Crafting {selectedSkill} questions...
              </p>
              <p className="text-[13.5px] text-[#64748B]">
                Tailoring a {difficulty.toLowerCase()} challenge for campus learners.
              </p>
            </div>
          )}

          {quiz && !quizFinished && activeQuestion && (
            <div className="surface-elevated rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[12px] font-semibold text-[#0F766E]">
                    {selectedSkill} · {difficulty} Challenge
                  </p>
                  <h3 className="mt-0.5 font-display text-[22px] font-semibold text-[#0B1921]">
                    {quiz.title}
                  </h3>
                </div>
                <span className="font-mono text-[13px] font-semibold tabular-nums text-[#64748B]">
                  Question {currentIndex + 1} / {quiz.questions.length}
                </span>
              </div>

              {/* Progress bar */}
              <div className="h-2 w-full bg-[#EFF3F4] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F766E] transition-all duration-300"
                  style={{
                    width: `${((currentIndex + (selectedOption !== null ? 1 : 0)) / quiz.questions.length) * 100}%`,
                  }}
                />
              </div>

              <p className="text-[18px] sm:text-[19px] font-medium text-[#0B1921] leading-snug">
                {activeQuestion.prompt}
              </p>

              <div className="space-y-3">
                {activeQuestion.options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const isCorrect = idx === activeQuestion.correctIndex;
                  const isPicked = idx === selectedOption;

                  let style =
                    'bg-white border-[#CBD5E1] text-[#0B1921] hover:border-[#0F766E] hover:bg-[#FAFBFD]';
                  if (answered) {
                    if (isCorrect) {
                      style = 'bg-[#ECFDF5] border-[#0F766E] text-[#064E3B]';
                    } else if (isPicked && !isCorrect) {
                      style = 'bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]';
                    } else {
                      style = 'bg-[#FAFBFD] border-[#E2E8F0] text-[#64748B]';
                    }
                  }

                  return (
                    <button
                      key={`${currentIndex}-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => handleChooseOption(idx)}
                      className={`w-full px-4 py-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${style} ${
                        answered ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      <span className="flex items-start gap-3 text-[14.5px] leading-snug">
                        <span className="font-mono text-[12px] font-semibold mt-0.5 text-[#64748B] shrink-0">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span>{opt}</span>
                      </span>
                      {answered && isCorrect && (
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F766E] shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          Correct
                        </span>
                      )}
                      {answered && isPicked && !isCorrect && (
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#DC2626] shrink-0">
                          <XCircle className="w-4 h-4" />
                          Incorrect
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-[13.5px] text-[#41525D] leading-relaxed">
                    <strong className="text-[#0B1921]">Why: </strong>
                    {activeQuestion.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-[13.5px] font-semibold text-white bg-[#0B1921] hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
                  >
                    {currentIndex + 1 >= quiz.questions.length ? 'View Results' : 'Next Question'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {quiz && quizFinished && (
            <div className="surface-elevated rounded-2xl p-7 sm:p-10 text-center space-y-6">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center">
                <Trophy className="w-8 h-8" />
              </div>

              <div>
                <p className="text-[12.5px] font-semibold text-[#0F766E]">
                  {selectedSkill} · {difficulty} Completed
                </p>
                <h3 className="mt-1 font-display text-[32px] font-semibold text-[#0B1921]">
                  {score} / {quiz.questions.length} Correct
                </h3>
                <p className="mt-2 text-[14.5px] text-[#41525D] max-w-md mx-auto">
                  {score === quiz.questions.length
                    ? 'Perfect score! You unlocked the full mastery bonus for this challenge.'
                    : score >= 2
                      ? 'Solid work! Claim your points and rupees, or retry a new set to hit 100%.'
                      : 'Nice warm-up! Review explanations as you practice and claim your participation bonus.'}
                </p>
              </div>

              <div className="max-w-sm mx-auto grid grid-cols-2 bg-[#F5F7F8] border border-[#DEE5E8] rounded-xl divide-x divide-[#DEE5E8]">
                <div className="py-4 px-3">
                  <p className="text-[11.5px] text-[#64748B]">Points Bonus</p>
                  <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#92400E]">
                    +{xpReward} pts
                  </p>
                </div>
                <div className="py-4 px-3">
                  <p className="text-[11.5px] text-[#64748B]">Rupee Bonus</p>
                  <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#0F766E]">
                    +₹{creditReward}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {!rewardClaimed ? (
                  <button
                    type="button"
                    onClick={handleClaimReward}
                    className="inline-flex items-center gap-2 px-6 py-3 text-[14px] font-semibold text-white bg-[#0F766E] hover:bg-[#0D5E58] rounded-xl transition-colors cursor-pointer min-h-[44px]"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Claim +{xpReward} pts &amp; +₹{creditReward}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2 px-5 py-3 text-[13.5px] font-semibold text-[#0F766E] bg-[#E7F6F3] rounded-xl">
                    <CheckCircle2 className="w-4 h-4" />
                    Reward synced to your account
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => void handleStartQuiz()}
                  className="inline-flex items-center gap-2 px-5 py-3 text-[14px] font-semibold text-[#0B1921] bg-white border border-[#CBD5E1] hover:border-[#0B1921] rounded-xl transition-colors cursor-pointer min-h-[44px]"
                >
                  <RotateCcw className="w-4 h-4" />
                  Try Another Quiz
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Achievement Trophy Shelf */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-3 border-b border-[#DEE5E8]">
          <div>
            <h2 className="font-display text-[26px] font-semibold text-[#0B1921]">
              Achievement Trophy Shelf
            </h2>
            <p className="mt-1 text-[13.5px] text-[#64748B]">
              Milestones automatically unlock from your real workshops, study logs, swaps, and AI
              quizzes.
            </p>
          </div>
          <span className="font-mono text-[13px] font-semibold tabular-nums text-[#0F766E]">
            {unlockedCount} of {badges.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.id}
                className={`rounded-2xl p-5 border transition-colors ${
                  badge.unlocked
                    ? 'bg-white border-[#0F766E]/40 shadow-[0_10px_28px_-22px_rgba(15,118,110,0.45)]'
                    : 'bg-[#FAFBFD] border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      badge.unlocked
                        ? 'bg-[#E7F6F3] text-[#0F766E]'
                        : 'bg-[#EFF3F4] text-[#94A3B8]'
                    }`}
                  >
                    {badge.unlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <span
                    className={`text-[11.5px] font-semibold ${
                      badge.unlocked ? 'text-[#0F766E]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {badge.unlocked ? 'Unlocked' : 'In progress'}
                  </span>
                </div>

                <h3
                  className={`mt-4 font-display text-[19px] font-semibold ${
                    badge.unlocked ? 'text-[#0B1921]' : 'text-[#64748B]'
                  }`}
                >
                  {badge.title}
                </h3>
                <p className="mt-1 text-[13px] text-[#64748B] leading-relaxed">{badge.criteria}</p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11.5px] font-mono tabular-nums text-[#64748B]">
                    <span>{badge.progressLabel}</span>
                    <span>{badge.pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-[#E8EEF1] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        badge.unlocked ? 'bg-[#0F766E]' : 'bg-[#94A3B8]'
                      }`}
                      style={{ width: `${badge.pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weekly Campus Target Strip */}
      <div className="rounded-2xl bg-[#0C211F] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-[12px] font-semibold text-[#5EEAD4]">Weekly Campus Targets</p>
          <h3 className="mt-1 font-display text-[24px] font-semibold text-white">
            Compare your pace with recommended peer-learning benchmarks
          </h3>
          <p className="mt-1.5 text-[13.5px] text-[#CBD5E1] leading-relaxed">
            Typical active SkillSwap members aim for 5 hours of focused study, a 5-day streak, and
            at least one quiz or skill swap every week.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-6 lg:gap-8 text-left shrink-0">
          <div>
            <p className="text-[11.5px] text-[#94A3B8]">Study Time</p>
            <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-white">
              {formatMinutes(totalStudyMinutes)}
            </p>
            <p className="text-[11px] text-[#5EEAD4]">Target 5h</p>
          </div>
          <div>
            <p className="text-[11.5px] text-[#94A3B8]">Active Streak</p>
            <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-white">
              {streakCount}d
            </p>
            <p className="text-[11px] text-[#5EEAD4]">Target 5d</p>
          </div>
          <div className="flex flex-col justify-end">
            <button
              type="button"
              onClick={onOpenAnalytics}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5EEAD4] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Full Analytics
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
