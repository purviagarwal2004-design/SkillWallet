import { FormEvent, useState } from 'react';
import { Bookmark, Check, Clock, Loader2, MapPin, Sparkles, X } from 'lucide-react';
import { EnrolledCourse, PeerCourse, SkillCategory, UserSkillProfile } from '../types/skillswap';
import { formatMinutes, MatchBreakdown } from '../utils/matching';
import { SKILL_CATEGORIES } from '../data/seedData';
import { requestSwapPitch } from '../services/aiService';
import { MediaFrame } from './MediaFrame';

interface CourseDetailModalProps {
  course: PeerCourse;
  match: MatchBreakdown;
  profile: UserSkillProfile;
  walletBalance: number;
  isSaved: boolean;
  enrollment?: EnrolledCourse;
  onClose: () => void;
  onToggleSave: (courseId: string) => void;
  onEnrollWithCredits: (course: PeerCourse) => void;
  onSubmitSwapRequest: (
    course: PeerCourse,
    offeredSkill: SkillCategory,
    message: string
  ) => void;
  onToggleModuleComplete: (courseId: string, moduleId: string) => void;
}

export function CourseDetailModal({
  course,
  match,
  profile,
  walletBalance,
  isSaved,
  enrollment,
  onClose,
  onToggleSave,
  onEnrollWithCredits,
  onSubmitSwapRequest,
  onToggleModuleComplete,
}: CourseDetailModalProps) {
  const defaultOffered =
    profile.teachingSkills.includes(course.seekingSkill)
      ? course.seekingSkill
      : profile.teachingSkills[0] || SKILL_CATEGORIES[0];

  const [showSwapForm, setShowSwapForm] = useState(false);
  const [offeredSkill, setOfferedSkill] = useState<SkillCategory>(defaultOffered);
  const [swapNote, setSwapNote] = useState(
    `Hi ${course.peerName.split(' ')[0]}, I'd love to exchange ${defaultOffered} sessions for ${course.category}.`
  );
  const [pitchLoading, setPitchLoading] = useState(false);
  const [pitchError, setPitchError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleDraftPitch = async () => {
    setPitchError(null);
    setPitchLoading(true);
    try {
      const { message } = await requestSwapPitch({
        peerName: course.peerName,
        courseTitle: course.title,
        offeredSkill,
        requestedSkill: course.category,
      });
      if (message) setSwapNote(message);
    } catch (err) {
      setPitchError(err instanceof Error ? err.message : 'Unable to draft pitch right now.');
    } finally {
      setPitchLoading(false);
    }
  };

  const canAfford = walletBalance >= course.credits;
  const completedCount = enrollment?.completedModuleIds.length ?? 0;
  const progressPct =
    course.modules.length > 0
      ? Math.round((completedCount / course.modules.length) * 100)
      : 0;

  const handleSwapSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!swapNote.trim()) return;
    onSubmitSwapRequest(course, offeredSkill, swapNote.trim());
    setShowSwapForm(false);
    setFeedback(`Simulated swap request sent to ${course.peerName} and added to your course list.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F172A]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-detail-title"
      onClick={onClose}
    >
      <div
        className="panel-enter relative w-full max-w-[780px] max-h-[90vh] bg-white rounded-xl border border-[#E2E8F0] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
          <div className="text-[12px] text-[#64748B] truncate">
            <span className="font-semibold text-[#0F172A]">{course.category}</span>
            <span aria-hidden="true"> · </span>
            <span>{course.level}</span>
            <span aria-hidden="true"> · </span>
            <span>{course.peerName}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(course.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-md border transition-colors cursor-pointer ${
                isSaved
                  ? 'border-[#0F766E] text-[#0F766E] bg-[#ECFDF5]'
                  : 'border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:border-[#94A3B8]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close course details"
              className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F4F7] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Media banner */}
        <div className="aspect-[16/9] max-h-[280px] w-full overflow-hidden border-b border-[#E2E8F0]">
          <MediaFrame
            imageUrl={course.imageUrl}
            plateVariant={course.plateVariant}
            category={course.category}
            alt={course.title}
            className="h-full w-full"
          />
        </div>

        {/* Content body */}
        <div className="p-6 sm:p-8 space-y-7">
          <div>
            <h2
              id="course-detail-title"
              className="font-display text-[26px] sm:text-[30px] leading-[1.2] font-semibold text-[#0F172A] text-balance"
            >
              {course.title}
            </h2>
            <p className="mt-3 text-[15px] text-[#475569] leading-[1.65]">
              {course.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0F766E]" />
                {course.format}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-4 h-4 text-[#0F766E]" />
                {course.sessionCount} sessions · {formatMinutes(course.totalMinutes)}
              </span>
              <span className="font-mono font-medium tabular-nums text-[#0F172A]">
                ₹{course.credits} or free swap
              </span>
              <span className="tabular-nums">
                Rating {course.rating.toFixed(1)} / 5.0
              </span>
            </div>
          </div>

          {/* Peer instructor & transparent match breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-[#E2E8F0]">
            <div>
              <p className="text-[12px] font-medium text-[#64748B]">Peer Instructor</p>
              <p className="mt-1 text-[15px] font-semibold text-[#0F172A]">{course.peerName}</p>
              <p className="text-[13px] text-[#475569]">
                {course.peerDepartment} · {course.peerYear}
              </p>
              <p className="mt-2 text-[13px] text-[#475569]">
                Open to learning:{' '}
                <span className="font-semibold text-[#0F172A]">{course.seekingSkill}</span>
              </p>
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#64748B]">Peer Match Indicator</p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-[22px] font-semibold tabular-nums text-[#0F766E]">
                  {match.score}%
                </span>
                <span className="text-[13px] font-medium text-[#0F172A]">{match.label}</span>
              </p>
              <p className="mt-1 text-[13px] text-[#475569] leading-relaxed">
                {match.explanation}
              </p>
            </div>
          </div>

          {/* Expected outcome */}
          <div>
            <h3 className="font-sans text-[14px] font-semibold text-[#0F172A]">
              Practical Outcome
            </h3>
            <p className="mt-1.5 text-[14px] text-[#475569] leading-relaxed">
              {course.outcome}
            </p>
          </div>

          {/* Interactive syllabus checklist */}
          <div>
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-sans text-[14px] font-semibold text-[#0F172A]">
                Session Breakdown ({course.modules.length} modules)
              </h3>
              {enrollment && (
                <span className="font-mono text-[12px] tabular-nums text-[#0F766E] font-medium">
                  {completedCount}/{course.modules.length} completed ({progressPct}%)
                </span>
              )}
            </div>

            {enrollment && (
              <div className="mt-2 h-1.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F766E] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}

            <ul className="mt-3 divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
              {course.modules.map((mod, idx) => {
                const isDone = enrollment?.completedModuleIds.includes(mod.id) ?? false;
                return (
                  <li key={mod.id} className="py-3.5 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      {enrollment ? (
                        <button
                          type="button"
                          onClick={() => onToggleModuleComplete(course.id, mod.id)}
                          aria-label={isDone ? `Mark ${mod.title} incomplete` : `Mark ${mod.title} complete`}
                          className={`mt-0.5 w-5 h-5 rounded border shrink-0 inline-flex items-center justify-center transition-colors cursor-pointer ${
                            isDone
                              ? 'bg-[#0F766E] border-[#0F766E] text-white'
                              : 'bg-white border-[#94A3B8] hover:border-[#0F766E]'
                          }`}
                        >
                          {isDone && <Check className="w-3.5 h-3.5" />}
                        </button>
                      ) : (
                        <span className="font-mono text-[12px] text-[#64748B] mt-0.5 shrink-0 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-[14px] font-medium ${
                            isDone ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                          }`}
                        >
                          {mod.title}
                        </p>
                        <p className="mt-0.5 text-[13px] text-[#64748B]">{mod.summary}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[12px] text-[#64748B] whitespace-nowrap shrink-0 tabular-nums">
                      {mod.duration}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {feedback && (
            <div className="px-4 py-3 rounded-md bg-[#ECFDF5] border border-[#A7F3D0] text-[13px] text-[#065F46]">
              {feedback}
            </div>
          )}

          {/* Action footer */}
          {!enrollment && !showSwapForm && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <p className="text-[12px] text-[#64748B]">
                Wallet balance:{' '}
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  ₹{walletBalance}
                </span>{' '}
                (simulated ₹ · earn +30 pts per module)
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSwapForm(true)}
                  className="px-4 py-2.5 text-[13px] font-semibold text-[#0F172A] bg-white border border-[#CBD5E1] hover:border-[#0F172A] rounded-md transition-colors whitespace-nowrap cursor-pointer min-h-[42px]"
                >
                  Propose Skill Swap
                </button>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    onEnrollWithCredits(course);
                    setFeedback(
                      `Enrolled for ₹${course.credits} (+20 pts). Check off modules above to earn +30 pts each.`
                    );
                  }}
                  className={`px-4 py-2.5 text-[13px] font-semibold rounded-md transition-colors whitespace-nowrap min-h-[42px] ${
                    canAfford
                      ? 'bg-[#0F766E] hover:bg-[#115E59] text-white cursor-pointer'
                      : 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                  }`}
                >
                  {canAfford
                    ? `Enroll · ₹${course.credits}`
                    : `Need ₹${course.credits - walletBalance} more`}
                </button>
              </div>
            </div>
          )}

          {showSwapForm && (
            <form onSubmit={handleSwapSubmit} className="pt-2 space-y-4 border-t border-[#E2E8F0]">
              <h3 className="text-[14px] font-semibold text-[#0F172A]">
                Send a Simulated Swap Proposal
              </h3>
              <div>
                <label
                  htmlFor="swap-offered-skill"
                  className="block text-[12px] font-medium text-[#475569] mb-1.5"
                >
                  Skill you offer in return
                </label>
                <select
                  id="swap-offered-skill"
                  value={offeredSkill}
                  onChange={(e) => setOfferedSkill(e.target.value as SkillCategory)}
                  className="w-full sm:w-64 px-3 py-2 text-[14px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A]"
                >
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="swap-note"
                    className="block text-[12px] font-medium text-[#475569]"
                  >
                    Short intro message
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleDraftPitch()}
                    disabled={pitchLoading}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F766E] hover:text-[#115E59] disabled:opacity-60 cursor-pointer"
                  >
                    {pitchLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    {pitchLoading ? 'Drafting...' : 'Draft Pitch with AI'}
                  </button>
                </div>
                <textarea
                  id="swap-note"
                  rows={3}
                  value={swapNote}
                  onChange={(e) => setSwapNote(e.target.value)}
                  className="w-full px-3 py-2 text-[14px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A]"
                  required
                />
                {pitchError && (
                  <p role="alert" className="mt-1.5 text-[12px] text-[#991B1B]">
                    {pitchError}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSwapForm(false)}
                  className="px-4 py-2 text-[13px] font-medium text-[#475569] hover:text-[#0F172A] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors cursor-pointer"
                >
                  Send Proposal
                </button>
              </div>
            </form>
          )}

          {enrollment && (
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#475569]">
              <span>
                Enrolled via{' '}
                <strong className="text-[#0F172A]">
                  {enrollment.mode === 'swap' ? 'Peer Skill Swap' : 'Simulated Rupees (₹)'}
                </strong>
                . Check off any session above to earn +30 pts per module.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
