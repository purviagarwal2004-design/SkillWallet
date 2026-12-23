import { FormEvent, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Clock,
  Flame,
  LogIn,
  LogOut,
  Mail,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import {
  EnrolledCourse,
  PeerCourse,
  SkillCategory,
  SkillLevel,
  StudySession,
  SwapRequest,
  UserSkillProfile,
  WalletTransaction,
} from '../types/skillswap';
import { SKILL_CATEGORIES } from '../data/seedData';
import { AuthHistoryEntry, formatAuthTimestamp } from '../utils/authHistory';
import { formatMinutes } from '../utils/matching';
import { SkillArenaView } from './SkillArenaView';

export type ProfileSubTab = 'info' | 'quizzes';

interface ProfileViewProps {
  subTab: ProfileSubTab;
  onChangeSubTab: (tab: ProfileSubTab) => void;
  authUser: User;
  profile: UserSkillProfile;
  firstName: string;
  xp: number;
  walletBalance: number;
  streakCount: number;
  enrollments: EnrolledCourse[];
  swapRequests: SwapRequest[];
  studySessions: StudySession[];
  activeSeconds: number;
  transactions: WalletTransaction[];
  courses: PeerCourse[];
  authHistory: AuthHistoryEntry[];
  onSaveProfileInfo: (displayName: string, program: string) => Promise<void>;
  onToggleTeachingSkill: (skill: SkillCategory) => void;
  onToggleLearningGoal: (skill: SkillCategory) => void;
  onSignOut: () => void;
  onSelectCourse: (course: PeerCourse) => void;
  onAwardQuizReward: (params: {
    skill: SkillCategory;
    difficulty: SkillLevel;
    score: number;
    total: number;
    xpReward: number;
    creditReward: number;
  }) => void;
  onOpenAnalytics: () => void;
  onOpenOfferModal: () => void;
}

export function ProfileView({
  subTab,
  onChangeSubTab,
  authUser,
  profile,
  firstName,
  xp,
  walletBalance,
  streakCount,
  enrollments,
  swapRequests,
  studySessions,
  activeSeconds,
  transactions,
  courses,
  authHistory,
  onSaveProfileInfo,
  onToggleTeachingSkill,
  onToggleLearningGoal,
  onSignOut,
  onSelectCourse,
  onAwardQuizReward,
  onOpenAnalytics,
  onOpenOfferModal,
}: ProfileViewProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftProgram, setDraftProgram] = useState(profile.program);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    setDraftName(profile.name);
    setDraftProgram(profile.program);
  }, [profile.name, profile.program]);

  const email = profile.email || authUser.email || 'Not available';
  const providerLabel = authUser.providerData[0]?.providerId === 'google.com'
    ? 'Google Account'
    : authUser.providerData[0]?.providerId || 'Email Account';
  const initials = firstName.slice(0, 1).toUpperCase() || 'S';

  const totalStudyMinutes = useMemo(
    () =>
      studySessions.reduce((sum, s) => sum + s.durationMinutes, 0) + Math.floor(activeSeconds / 60),
    [studySessions, activeSeconds]
  );

  const completedQuizCount = useMemo(
    () => transactions.filter((t) => t.label.startsWith('Quiz Challenge:')).length,
    [transactions]
  );

  const hostedCourses = useMemo(
    () => courses.filter((c) => c.ownerId === authUser.uid || c.isUserCreated),
    [courses, authUser.uid]
  );

  const enrolledItems = useMemo(
    () =>
      enrollments
        .map((enr) => {
          const course = courses.find((c) => c.id === enr.courseId);
          return course ? { enrollment: enr, course } : null;
        })
        .filter((item): item is { enrollment: EnrolledCourse; course: PeerCourse } => Boolean(item)),
    [enrollments, courses]
  );

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) {
      setSaveFeedback('Please enter a display name.');
      return;
    }
    setSaving(true);
    setSaveFeedback(null);
    try {
      await onSaveProfileInfo(draftName.trim(), draftProgram.trim());
      setEditing(false);
      setSaveFeedback('Profile saved to your cloud account.');
    } catch (err) {
      setSaveFeedback(err instanceof Error ? err.message : 'Unable to save profile right now.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel-enter max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-10">
      {/* Header with sub-tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#DEE5E8]">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-[#E7F6F3] border border-[#0F766E]/20 flex items-center justify-center shrink-0">
            {profile.photoURL && !avatarFailed ? (
              <img
                src={profile.photoURL}
                alt={profile.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display text-[28px] font-semibold text-[#0F766E]">
                {initials}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-[30px] sm:text-[38px] leading-[1.1] font-semibold text-[#0B1921] truncate">
              {profile.name}
            </h1>
            <p className="mt-1 text-[14px] text-[#41525D] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Mail className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                <span className="truncate">{email}</span>
              </span>
              <span className="text-[#CBD5E1]">·</span>
              <span>{profile.program}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center gap-1 p-1 bg-[#E8EEF1] rounded-xl"
            role="tablist"
            aria-label="Account sections"
          >
            {(
              [
                { id: 'info', label: 'Profile & Login Info' },
                { id: 'quizzes', label: 'Quizzes & Badges' },
              ] as { id: ProfileSubTab; label: string }[]
            ).map((tab) => {
              const active = subTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeSubTab(tab.id)}
                  className={`px-3.5 py-2 text-[13px] font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer min-h-[38px] ${
                    active
                      ? 'bg-white text-[#0B1921] shadow-sm'
                      : 'text-[#475569] hover:text-[#0B1921]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-[#991B1B] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-xl transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {subTab === 'info' ? (
        <div className="space-y-8">
          {/* Account KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DEE5E8] rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-[#DEE5E8]">
            <div className="p-5 sm:p-6">
              <p className="text-[12px] font-medium text-[#64748B] inline-flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-[#0F766E]" />
                Rupee Wallet (₹)
              </p>
              <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums text-[#0B1921]">
                ₹{walletBalance}
              </p>
            </div>

            <div className="p-5 sm:p-6 border-l border-[#DEE5E8] lg:border-l-0">
              <p className="text-[12px] font-medium text-[#64748B] inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#92400E]" />
                Active Streak
              </p>
              <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums text-[#92400E]">
                {streakCount} <span className="text-[13px] font-normal text-[#64748B]">days</span>
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-[12px] font-medium text-[#64748B] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#0F766E]" />
                Weekly Study Time
              </p>
              <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums text-[#0B1921]">
                {formatMinutes(totalStudyMinutes)}
              </p>
            </div>

            <div className="p-5 sm:p-6 border-l border-[#DEE5E8] lg:border-l-0">
              <p className="text-[12px] font-medium text-[#64748B] inline-flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#0F766E]" />
                Experience &amp; Quizzes
              </p>
              <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums text-[#0F766E]">
                {xp} <span className="text-[13px] font-normal text-[#64748B]">pts · {completedQuizCount} quiz</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Editable Profile Details + Login & Session Info */}
            <div className="lg:col-span-7 space-y-6">
              <div className="surface-elevated rounded-2xl p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <UserIcon className="w-4 h-4 text-[#0F766E]" />
                    <h2 className="font-sans text-[16px] font-semibold text-[#0B1921]">
                      Personal Information
                    </h2>
                  </div>
                  {!editing && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(true);
                        setSaveFeedback(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold text-[#0F766E] bg-[#E7F6F3] hover:bg-[#D1FAE5] rounded-lg transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Profile
                    </button>
                  )}
                </div>

                {editing ? (
                  <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
                    <div>
                      <label htmlFor="profile-name" className="block text-[12.5px] font-semibold text-[#0B1921]">
                        Display Name
                      </label>
                      <input
                        id="profile-name"
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        maxLength={100}
                        className="mt-1.5 w-full px-3.5 py-2.5 text-[14px] bg-[#FAFBFD] border border-[#CBD5E1] rounded-lg text-[#0B1921] min-h-[42px]"
                      />
                    </div>
                    <div>
                      <label htmlFor="profile-program" className="block text-[12.5px] font-semibold text-[#0B1921]">
                        Department / Program
                      </label>
                      <input
                        id="profile-program"
                        type="text"
                        value={draftProgram}
                        onChange={(e) => setDraftProgram(e.target.value)}
                        maxLength={120}
                        placeholder="e.g. Computer Science · Sophomore"
                        className="mt-1.5 w-full px-3.5 py-2.5 text-[14px] bg-[#FAFBFD] border border-[#CBD5E1] rounded-lg text-[#0B1921] min-h-[42px]"
                      />
                    </div>
                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#0D5E58] disabled:opacity-60 rounded-lg cursor-pointer min-h-[40px]"
                      >
                        <Check className="w-4 h-4" />
                        {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(false);
                          setDraftName(profile.name);
                          setDraftProgram(profile.program);
                        }}
                        className="px-4 py-2 text-[13px] font-medium text-[#475569] hover:text-[#0B1921] border border-[#CBD5E1] rounded-lg cursor-pointer min-h-[40px]"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-[14px]">
                    <div>
                      <dt className="text-[12px] font-medium text-[#64748B]">Full Name</dt>
                      <dd className="mt-0.5 font-semibold text-[#0B1921]">{profile.name}</dd>
                    </div>
                    <div>
                      <dt className="text-[12px] font-medium text-[#64748B]">Email Address</dt>
                      <dd className="mt-0.5 font-medium text-[#0B1921] break-all">{email}</dd>
                    </div>
                    <div>
                      <dt className="text-[12px] font-medium text-[#64748B]">Program / Department</dt>
                      <dd className="mt-0.5 font-medium text-[#0B1921]">{profile.program}</dd>
                    </div>
                    <div>
                      <dt className="text-[12px] font-medium text-[#64748B]">Account ID</dt>
                      <dd className="mt-0.5 font-mono text-[12.5px] text-[#41525D]">
                        {authUser.uid.slice(0, 12)}…
                      </dd>
                    </div>
                  </dl>
                )}

                {saveFeedback && (
                  <p className="text-[13px] font-medium text-[#0F766E]">{saveFeedback}</p>
                )}
              </div>

              {/* Login & Session Details */}
              <div className="surface-elevated rounded-2xl p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
                    <h2 className="font-sans text-[16px] font-semibold text-[#0B1921]">
                      Login &amp; Session Information
                    </h2>
                  </div>
                  <span className="text-[12px] font-semibold text-[#0F766E]">
                    Active session
                  </span>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-[14px] pb-4 border-b border-[#F1F4F7]">
                  <div>
                    <dt className="text-[12px] font-medium text-[#64748B]">Signed-In Account</dt>
                    <dd className="mt-0.5 font-semibold text-[#0B1921] break-all">{email}</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-medium text-[#64748B]">Sign-In Provider</dt>
                    <dd className="mt-0.5 font-medium text-[#0B1921]">
                      {providerLabel} · {authUser.emailVerified ? 'Verified' : 'Unverified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-medium text-[#64748B]">Last Sign-In</dt>
                    <dd className="mt-0.5 font-mono text-[12.5px] text-[#0B1921]">
                      {formatAuthTimestamp(authUser.metadata.lastSignInTime)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-medium text-[#64748B]">Account Created</dt>
                    <dd className="mt-0.5 font-mono text-[12.5px] text-[#0B1921]">
                      {formatAuthTimestamp(authUser.metadata.creationTime)}
                    </dd>
                  </div>
                </dl>

                {/* Login / Logout History Table */}
                <div>
                  <h3 className="text-[13px] font-semibold text-[#0B1921]">
                    Recent Login &amp; Logout Activity (This Device)
                  </h3>
                  {authHistory.length === 0 ? (
                    <p className="mt-2 text-[13px] text-[#64748B]">
                      Session activity will appear here as you sign in and sign out.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-[#F1F4F7] border border-[#E2E8F0] rounded-xl overflow-hidden bg-[#FAFBFD]">
                      {authHistory.slice(0, 8).map((entry) => (
                        <li
                          key={entry.id}
                          className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {entry.action === 'Signed in' ? (
                              <LogIn className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                            ) : (
                              <LogOut className="w-3.5 h-3.5 text-[#92400E] shrink-0" />
                            )}
                            <span
                              className={`font-semibold shrink-0 ${
                                entry.action === 'Signed in' ? 'text-[#0F766E]' : 'text-[#92400E]'
                              }`}
                            >
                              {entry.action}
                            </span>
                            <span className="text-[#41525D] truncate">{entry.email}</span>
                          </div>
                          <span className="font-mono text-[11.5px] text-[#64748B] tabular-nums shrink-0">
                            {formatAuthTimestamp(entry.timestamp)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-white bg-[#0B1921] hover:bg-[#1E293B] rounded-lg transition-colors cursor-pointer min-h-[40px]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Switch Account
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-[#991B1B] bg-white hover:bg-[#FEF2F2] border border-[#FECACA] rounded-lg transition-colors cursor-pointer min-h-[40px]"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Log Out Safely
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Skills + Courses + Quick Links */}
            <div className="lg:col-span-5 space-y-6">
              <div className="surface-elevated rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0F766E]" />
                  <h2 className="font-sans text-[16px] font-semibold text-[#0B1921]">
                    Skills &amp; Learning Goals
                  </h2>
                </div>

                <div>
                  <p className="text-[12px] font-semibold text-[#0B1921]">Skills You Can Teach</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SKILL_CATEGORIES.map((skill) => {
                      const active = profile.teachingSkills.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => onToggleTeachingSkill(skill)}
                          className={`px-3 py-1.5 text-[12.5px] font-medium rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0F766E] text-white border-[#0F766E]'
                              : 'bg-white text-[#475569] border-[#DEE5E8] hover:border-[#0F766E]'
                          }`}
                        >
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[12px] font-semibold text-[#0B1921]">Skills You Want to Learn</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SKILL_CATEGORIES.map((skill) => {
                      const active = profile.learningGoals.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => onToggleLearningGoal(skill)}
                          className={`px-3 py-1.5 text-[12.5px] font-medium rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/60'
                              : 'bg-white text-[#475569] border-[#DEE5E8] hover:border-[#92400E]'
                          }`}
                        >
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="surface-elevated rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#0F766E]" />
                    <h2 className="font-sans text-[16px] font-semibold text-[#0B1921]">
                      Your Workshops &amp; Courses
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenOfferModal}
                    className="text-[12.5px] font-semibold text-[#0F766E] hover:text-[#0D5E58] cursor-pointer"
                  >
                    + Offer skill
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-[#FAFBFD] border border-[#E2E8F0] p-3">
                    <p className="font-mono text-[18px] font-semibold tabular-nums text-[#0B1921]">
                      {enrolledItems.length}
                    </p>
                    <p className="text-[11px] text-[#64748B]">Enrolled</p>
                  </div>
                  <div className="rounded-xl bg-[#FAFBFD] border border-[#E2E8F0] p-3">
                    <p className="font-mono text-[18px] font-semibold tabular-nums text-[#0F766E]">
                      {hostedCourses.length}
                    </p>
                    <p className="text-[11px] text-[#64748B]">Hosted</p>
                  </div>
                  <div className="rounded-xl bg-[#FAFBFD] border border-[#E2E8F0] p-3">
                    <p className="font-mono text-[18px] font-semibold tabular-nums text-[#92400E]">
                      {swapRequests.length}
                    </p>
                    <p className="text-[11px] text-[#64748B]">Swaps</p>
                  </div>
                </div>

                {enrolledItems.length > 0 && (
                  <ul className="divide-y divide-[#F1F4F7] text-[13px]">
                    {enrolledItems.slice(0, 4).map(({ course, enrollment }) => {
                      const pct = Math.round(
                        (enrollment.completedModuleIds.length / Math.max(1, course.modules.length)) * 100
                      );
                      return (
                        <li key={course.id} className="py-2 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course)}
                            className="text-left font-medium text-[#0B1921] hover:text-[#0F766E] truncate cursor-pointer"
                          >
                            {course.title}
                          </button>
                          <span className="font-mono text-[12px] text-[#0F766E] tabular-nums shrink-0">
                            {pct}%
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="pt-2 flex flex-wrap gap-3 text-[13px] font-semibold">
                  <button
                    type="button"
                    onClick={() => onChangeSubTab('quizzes')}
                    className="inline-flex items-center gap-1 text-[#0F766E] hover:text-[#0D5E58] cursor-pointer"
                  >
                    Open Quizzes &amp; Badges
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAnalytics}
                    className="inline-flex items-center gap-1 text-[#41525D] hover:text-[#0B1921] cursor-pointer"
                  >
                    Study Analytics
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <SkillArenaView
          embedded
          profileName={firstName}
          xp={xp}
          streakCount={streakCount}
          enrollments={enrollments}
          swapRequests={swapRequests}
          studySessions={studySessions}
          activeSeconds={activeSeconds}
          transactions={transactions}
          courses={courses}
          currentUserId={authUser.uid}
          onAwardQuizReward={onAwardQuizReward}
          onOpenAnalytics={onOpenAnalytics}
        />
      )}
    </section>
  );
}
