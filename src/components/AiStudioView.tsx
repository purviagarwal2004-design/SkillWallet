import { FormEvent, useState } from 'react';
import { ArrowRight, Compass, Loader2, Send, Sparkles, Trash2 } from 'lucide-react';
import {
  AiInsightRecord,
  PeerCourse,
  SkillCategory,
  UserSkillProfile,
} from '../types/skillswap';
import { SKILL_CATEGORIES } from '../data/seedData';
import {
  MatchAdvisorResult,
  requestMatchAdvice,
  requestStudyCoach,
} from '../services/aiService';

interface AiStudioViewProps {
  profile: UserSkillProfile;
  courses: PeerCourse[];
  enrolledTitles: string[];
  savedInsights: AiInsightRecord[];
  onSaveInsight: (insight: Omit<AiInsightRecord, 'createdAtLabel'>) => Promise<void>;
  onDeleteInsight: (insightId: string) => Promise<void>;
  onSelectCourse: (course: PeerCourse) => void;
}

const QUICK_PROMPTS: { skill: SkillCategory; prompt: string }[] = [
  { skill: 'Java', prompt: 'Give me a 3-step plan to master Java interfaces before my lab exam.' },
  { skill: 'UI/UX', prompt: 'How can I critique my own wireframe spacing and typography contrast?' },
  { skill: 'Python', prompt: 'What is the cleanest workflow to clean and plot a messy CSV dataset?' },
  { skill: 'Photography', prompt: 'How should I balance shutter speed and aperture for afternoon street light?' },
];

export function AiStudioView({
  profile,
  courses,
  enrolledTitles,
  savedInsights,
  onSaveInsight,
  onDeleteInsight,
  onSelectCourse,
}: AiStudioViewProps) {
  const [goalNote, setGoalNote] = useState('');
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorError, setAdvisorError] = useState<string | null>(null);
  const [advisorResult, setAdvisorResult] = useState<MatchAdvisorResult | null>(null);

  const [focusSkill, setFocusSkill] = useState<SkillCategory>(
    profile.learningGoals[0] || 'Python'
  );
  const [question, setQuestion] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachReply, setCoachReply] = useState<{ question: string; answer: string } | null>(null);

  const handleRunAdvisor = async (e: FormEvent) => {
    e.preventDefault();
    setAdvisorError(null);
    setAdvisorLoading(true);
    try {
      const result = await requestMatchAdvice({
        teachingSkills: profile.teachingSkills,
        learningGoals: profile.learningGoals,
        goalNote: goalNote.trim(),
        courses,
      });
      setAdvisorResult(result);

      await onSaveInsight({
        id: `ai-match-${Date.now()}`,
        kind: 'match',
        title: result.headline || 'Peer Match Strategy',
        prompt: goalNote.trim() || `${profile.teachingSkills.join(', ')} ↔ ${profile.learningGoals.join(', ')}`,
        content: `${result.summary}\n\nRecommended Swap: ${result.topMatchTitle} (${result.topMatchPeer})\n${result.rationale}\n\nNext steps:\n${result.actionSteps.map((s) => `• ${s}`).join('\n')}`,
      });
    } catch (err) {
      setAdvisorError(err instanceof Error ? err.message : 'Unable to generate match advice.');
    } finally {
      setAdvisorLoading(false);
    }
  };

  const handleAskCoach = async (promptOverride?: string, skillOverride?: SkillCategory) => {
    const activeQuestion = (promptOverride ?? question).trim();
    const activeSkill = skillOverride ?? focusSkill;
    if (activeQuestion.length < 3) {
      setCoachError('Enter a question of at least 3 characters.');
      return;
    }

    setCoachError(null);
    setCoachLoading(true);
    try {
      const { reply } = await requestStudyCoach({
        question: activeQuestion,
        focusSkill: activeSkill,
        enrolledTitles,
      });
      setCoachReply({ question: activeQuestion, answer: reply });
      if (!promptOverride) setQuestion('');

      await onSaveInsight({
        id: `ai-coach-${Date.now()}`,
        kind: 'coach',
        title: `${activeSkill} Study Note`,
        prompt: activeQuestion.slice(0, 480),
        content: reply.slice(0, 3900),
      });
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Unable to reach AI Study Coach.');
    } finally {
      setCoachLoading(false);
    }
  };

  const recommendedCourse = advisorResult
    ? courses.find(
        (c) =>
          c.title.toLowerCase() === advisorResult.topMatchTitle.toLowerCase() ||
          c.peerName.toLowerCase() === advisorResult.topMatchPeer.toLowerCase()
      )
    : undefined;

  return (
    <section className="panel-enter max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-12">
      {/* Section Header */}
      <div className="max-w-2xl">
        <p className="text-[12px] font-semibold tracking-wide text-[#0F766E]">
          AI-Assisted Peer Learning
        </p>
        <h1 className="mt-2 font-display text-[32px] sm:text-[42px] leading-[1.12] font-semibold text-[#0F172A] text-balance">
          Smart guidance for your next skill swap
        </h1>
        <p className="mt-3 text-[16px] text-[#475569] leading-[1.6]">
          Compare your current teaching strengths and goals against the live campus catalog, or ask
          for focused study tips. Every generated note saves privately to your account.
        </p>
      </div>

      {/* Main 2-column AI workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Column 1: AI Match Advisor */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] text-[#0F766E] flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-[22px] font-semibold text-[#0F172A]">
                Peer Match Advisor
              </h2>
              <p className="text-[13px] text-[#64748B] mt-0.5">
                Teaching: {profile.teachingSkills.join(', ') || 'None selected'} · Goals:{' '}
                {profile.learningGoals.join(', ') || 'None selected'}
              </p>
            </div>
          </div>

          <form onSubmit={handleRunAdvisor} className="space-y-4">
            <div>
              <label
                htmlFor="ai-goal-note"
                className="block text-[13px] font-medium text-[#0F172A] mb-1.5"
              >
                Optional learning goal or deadline
              </label>
              <textarea
                id="ai-goal-note"
                rows={3}
                value={goalNote}
                onChange={(e) => setGoalNote(e.target.value)}
                placeholder="e.g., I want to learn enough Python data plotting before my mini-project demo next Friday..."
                className="w-full px-3.5 py-2.5 text-[14px] bg-[#FAFBFD] border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8]"
              />
            </div>

            <button
              type="submit"
              disabled={advisorLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-[14px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              {advisorLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing peer catalog...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Recommend Best Swap
                </>
              )}
            </button>
          </form>

          {advisorError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#991B1B]"
            >
              {advisorError}
            </div>
          )}

          {advisorResult && (
            <div className="pt-5 border-t border-[#E2E8F0] space-y-4">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-[#0F766E]">
                  Recommended Strategy
                </p>
                <h3 className="mt-1 font-display text-[20px] font-semibold text-[#0F172A]">
                  {advisorResult.headline}
                </h3>
                <p className="mt-2 text-[14px] text-[#475569] leading-relaxed">
                  {advisorResult.summary}
                </p>
              </div>

              <div className="bg-[#F6F9F8] border border-[#D1FAE5] rounded-xl p-4 space-y-1.5">
                <p className="text-[12px] font-medium text-[#065F46]">Top Suggested Peer</p>
                <p className="text-[15px] font-semibold text-[#0F172A]">
                  {advisorResult.topMatchTitle}
                </p>
                <p className="text-[13px] text-[#475569]">With {advisorResult.topMatchPeer}</p>
                <p className="text-[13px] text-[#475569] pt-1 leading-relaxed">
                  {advisorResult.rationale}
                </p>
                {recommendedCourse && (
                  <button
                    type="button"
                    onClick={() => onSelectCourse(recommendedCourse)}
                    className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer"
                  >
                    Open workshop details
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {advisorResult.actionSteps?.length > 0 && (
                <div>
                  <p className="text-[12px] font-semibold text-[#0F172A] mb-2">
                    Suggested 2-week plan
                  </p>
                  <ol className="space-y-2 text-[13px] text-[#475569]">
                    {advisorResult.actionSteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="font-mono text-[12px] font-semibold text-[#0F766E] mt-0.5 tabular-nums">
                          0{i + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Column 2: Interactive AI Study Coach */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-[22px] font-semibold text-[#0F172A]">
                AI Study Coach
              </h2>
              <p className="text-[13px] text-[#64748B] mt-0.5">
                Ask for study checklists, project ideas, or concept breakdowns across any campus
                skill.
              </p>
            </div>
          </div>

          {/* Skill selector */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Study coach focus skill">
            {SKILL_CATEGORIES.map((skill) => {
              const active = focusSkill === skill;
              return (
                <button
                  key={skill}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFocusSkill(skill)}
                  className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-[#F1F4F7] text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {skill}
                </button>
              );
            })}
          </div>

          {/* Question input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAskCoach();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask about ${focusSkill} concepts, assignments, or practice plans...`}
              aria-label="Ask the AI Study Coach"
              className="flex-1 px-4 py-3 text-[14px] bg-[#FAFBFD] border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] min-h-[46px]"
            />
            <button
              type="submit"
              disabled={coachLoading}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-[14px] font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[46px]"
            >
              {coachLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{coachLoading ? 'Thinking' : 'Ask Coach'}</span>
            </button>
          </form>

          {/* Starter prompt shortcuts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.prompt}
                type="button"
                disabled={coachLoading}
                onClick={() => {
                  setFocusSkill(item.skill);
                  setQuestion(item.prompt);
                  void handleAskCoach(item.prompt, item.skill);
                }}
                className="text-left px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#0F766E] hover:bg-[#F8FCFB] transition-colors text-[12px] text-[#475569] leading-snug cursor-pointer"
              >
                <span className="font-semibold text-[#0F172A]">{item.skill}:</span> {item.prompt}
              </button>
            ))}
          </div>

          {coachError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#991B1B]"
            >
              {coachError}
            </div>
          )}

          {coachReply && (
            <div className="pt-5 border-t border-[#E2E8F0] space-y-2.5">
              <p className="text-[12px] font-semibold text-[#0F766E]">
                Answer for “{coachReply.question}”
              </p>
              <div className="text-[14px] text-[#334155] leading-[1.7] whitespace-pre-wrap bg-[#FAFBFD] border border-[#E2E8F0] rounded-xl p-5">
                {coachReply.answer}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved AI Insights History */}
      <div>
        <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#E2E8F0]">
          <h2 className="font-display text-[22px] font-semibold text-[#0F172A]">
            Saved AI Notes ({savedInsights.length})
          </h2>
          <p className="text-[12px] text-[#64748B]">Stored privately in your account</p>
        </div>

        {savedInsights.length === 0 ? (
          <p className="mt-4 text-[14px] text-[#64748B]">
            Run the Peer Match Advisor or ask the Study Coach above to build your personal note
            history.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedInsights.map((insight) => (
              <article
                key={insight.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {insight.kind === 'match' ? 'Match Strategy' : 'Study Note'} ·{' '}
                      {insight.createdAtLabel}
                    </p>
                    <h3 className="mt-0.5 text-[15px] font-semibold text-[#0F172A]">
                      {insight.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteInsight(insight.id)}
                    aria-label={`Delete ${insight.title}`}
                    className="p-1.5 text-[#94A3B8] hover:text-[#DC2626] rounded-md transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[13px] text-[#475569] leading-relaxed whitespace-pre-wrap line-clamp-5">
                  {insight.content}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
