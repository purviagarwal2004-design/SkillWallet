import { Bookmark, Check, Flame, RotateCcw } from 'lucide-react';
import {
  EnrolledCourse,
  PeerCourse,
  SkillCategory,
  StreakDay,
  StudySession,
} from '../types/skillswap';
import { computeActiveStreak, formatDateLabel, getXpTier } from '../utils/matching';
import { StudyAnalyticsPanel } from './StudyAnalyticsPanel';

interface ProgressStreakViewProps {
  xp: number;
  streakDays: StreakDay[];
  currentDayIndex: number;
  checkedInToday: boolean;
  learningGoals: SkillCategory[];
  courses: PeerCourse[];
  enrollments: EnrolledCourse[];
  savedCourseIds: string[];
  studySessions: StudySession[];
  activeSeconds: number;
  timerRunning: boolean;
  timerSkill: SkillCategory;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onChangeTimerSkill: (skill: SkillCategory) => void;
  onSaveLiveSession: (label: string) => void;
  onLogQuickSession: (skill: SkillCategory, durationMinutes: number, label: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onDailyCheckIn: () => void;
  onSimulateNextDay: () => void;
  onToggleModuleComplete: (courseId: string, moduleId: string) => void;
  onSelectCourse: (course: PeerCourse) => void;
  onToggleSave: (courseId: string) => void;
  onBrowseCatalog: () => void;
  showStudyPanel?: boolean;
  embedded?: boolean;
}

export function ProgressStreakView({
  xp,
  streakDays,
  currentDayIndex,
  checkedInToday,
  learningGoals,
  courses,
  enrollments,
  savedCourseIds,
  studySessions,
  activeSeconds,
  timerRunning,
  timerSkill,
  onToggleTimer,
  onResetTimer,
  onChangeTimerSkill,
  onSaveLiveSession,
  onLogQuickSession,
  onDeleteSession,
  onDailyCheckIn,
  onSimulateNextDay,
  onToggleModuleComplete,
  onSelectCourse,
  onToggleSave,
  onBrowseCatalog,
  showStudyPanel = true,
  embedded = false,
}: ProgressStreakViewProps) {
  const streakCount = computeActiveStreak(streakDays, currentDayIndex);
  const tier = getXpTier(xp);
  const currentDayLabel = (streakDays[currentDayIndex]?.dayLabel || 'Mon') as StudySession['dayLabel'];

  const enrolledItems = enrollments
    .map((enr) => {
      const course = courses.find((c) => c.id === enr.courseId);
      return course ? { enrollment: enr, course } : null;
    })
    .filter((item): item is { enrollment: EnrolledCourse; course: PeerCourse } => Boolean(item));

  const savedCourses = courses.filter((c) => savedCourseIds.includes(c.id));

  const totalCompletedModules = enrolledItems.reduce(
    (sum, item) => sum + item.enrollment.completedModuleIds.length,
    0
  );
  const totalAssignedModules = enrolledItems.reduce(
    (sum, item) => sum + item.course.modules.length,
    0
  );
  const overallProgress =
    totalAssignedModules > 0
      ? Math.round((totalCompletedModules / totalAssignedModules) * 100)
      : 0;

  return (
    <section
      className={
        embedded
          ? 'space-y-10'
          : 'panel-enter max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-12'
      }
    >
      {!embedded && (
        <div className="max-w-2xl">
          <h1 className="font-display text-[32px] sm:text-[40px] leading-[1.15] font-semibold text-[#0F172A] text-balance">
            Learning streak and course progress
          </h1>
          <p className="mt-3 text-[16px] text-[#475569] leading-[1.6]">
            Track your weekly momentum, check off session modules as you practice, and preview how
            simulated XP tiers respond in the browser.
          </p>
        </div>
      )}

      {/* Top row: Learning Streak Module + XP Tier Display */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Streak card */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[12px] font-medium text-[#64748B]">Weekly Learning Streak</p>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-mono text-[42px] font-semibold leading-none tabular-nums text-[#0F172A]">
                  {streakCount}
                </span>
                <span className="text-[16px] text-[#475569]">
                  {streakCount === 1 ? 'day active' : 'days active'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onDailyCheckIn}
                disabled={checkedInToday}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold rounded-md transition-colors whitespace-nowrap min-h-[42px] ${
                  checkedInToday
                    ? 'bg-[#ECFDF5] text-[#0F766E] border border-[#A7F3D0] cursor-default'
                    : 'bg-[#0F766E] hover:bg-[#115E59] text-white cursor-pointer'
                }`}
              >
                {checkedInToday ? (
                  <>
                    <Check className="w-4 h-4" />
                    Checked in today
                  </>
                ) : (
                  <>
                    <Flame className="w-4 h-4" />
                    Daily Check-In (+25 XP)
                  </>
                )}
              </button>

              {checkedInToday && (
                <button
                  type="button"
                  onClick={onSimulateNextDay}
                  title="Advance demo clock by one day to test streak progression"
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-[12px] font-medium text-[#475569] hover:text-[#0F172A] border border-[#CBD5E1] rounded-md transition-colors whitespace-nowrap min-h-[42px] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Next Day
                </button>
              )}
            </div>
          </div>

          {/* 7-day grid */}
          <div className="mt-8 grid grid-cols-7 gap-2 sm:gap-3">
            {streakDays.map((day, idx) => {
              const isToday = idx === currentDayIndex;
              return (
                <div
                  key={day.dayLabel}
                  className={`flex flex-col items-center justify-center rounded-lg py-3 px-1 border transition-colors ${
                    day.completed
                      ? 'bg-[#FEF3C7] border-[#F59E0B]/40 text-[#92400E]'
                      : isToday
                        ? 'bg-[#F8F9FB] border-[#0F766E] text-[#0F172A]'
                        : 'bg-[#F8F9FB] border-[#E2E8F0] text-[#64748B]'
                  }`}
                >
                  <span className="text-[11px] font-semibold">{day.dayLabel}</span>
                  <div className="mt-2 w-6 h-6 rounded-full flex items-center justify-center">
                    {day.completed ? (
                      <Check className="w-4 h-4 text-[#92400E]" />
                    ) : (
                      <span className="text-[11px] font-mono tabular-nums text-[#94A3B8]">—</span>
                    )}
                  </div>
                  <span className="mt-1 font-mono text-[10px] tabular-nums">
                    {day.completed ? `${day.xpEarned}xp` : isToday ? 'Today' : '0xp'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* XP Tier & Overall Progress summary */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Simulated Experience Level</p>
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[26px] font-semibold text-[#0F172A]">
                Level {tier.level} · {tier.title}
              </h2>
              <span className="font-mono text-[15px] font-semibold tabular-nums text-[#92400E]">
                {xp} XP
              </span>
            </div>

            <div className="mt-4">
              <div className="h-2.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F766E] transition-all duration-300"
                  style={{ width: `${tier.percent}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px] font-mono tabular-nums text-[#64748B]">
                <span>{tier.currentMin} XP</span>
                <span>{tier.nextMax - xp > 0 ? `${tier.nextMax - xp} XP to next tier` : 'Top tier reached'}</span>
                <span>{tier.nextMax} XP</span>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E2E8F0] grid grid-cols-2 gap-4">
            <div>
              <p className="text-[12px] text-[#64748B]">Modules Finished</p>
              <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#0F172A]">
                {totalCompletedModules}/{totalAssignedModules}
              </p>
            </div>
            <div>
              <p className="text-[12px] text-[#64748B]">Overall Completion</p>
              <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#0F766E]">
                {overallProgress}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Live Study Time Tracker & AI Habit Analytics */}
      {showStudyPanel && (
        <StudyAnalyticsPanel
          activeSeconds={activeSeconds}
          timerRunning={timerRunning}
          timerSkill={timerSkill}
          currentDayLabel={currentDayLabel}
          activeStreak={streakCount}
          learningGoals={learningGoals}
          sessions={studySessions}
          onToggleTimer={onToggleTimer}
          onResetTimer={onResetTimer}
          onChangeTimerSkill={onChangeTimerSkill}
          onSaveLiveSession={onSaveLiveSession}
          onLogQuickSession={onLogQuickSession}
          onDeleteSession={onDeleteSession}
        />
      )}

      {/* Enrolled courses with interactive module checklists */}
      <div>
        <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#E2E8F0]">
          <h2 className="font-display text-[24px] font-semibold text-[#0F172A]">
            Active Courses ({enrolledItems.length})
          </h2>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="text-[13px] font-medium text-[#0F766E] hover:text-[#115E59] cursor-pointer"
          >
            Browse more skills
          </button>
        </div>

        {enrolledItems.length === 0 ? (
          <div className="mt-6 bg-white border border-[#E2E8F0] rounded-xl p-8 text-center">
            <p className="text-[15px] text-[#475569]">
              You have not enrolled in any peer workshops yet.
            </p>
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="mt-4 px-4 py-2 text-[13px] font-semibold text-white bg-[#0F766E] rounded-md cursor-pointer"
            >
              Explore Skill Catalog
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {enrolledItems.map(({ enrollment, course }) => {
              const completed = enrollment.completedModuleIds.length;
              const pct = Math.round((completed / course.modules.length) * 100);
              return (
                <div
                  key={course.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[12px] text-[#64748B]">
                        {course.category} · {course.peerName} · Started{' '}
                        {formatDateLabel(enrollment.enrolledAt)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="mt-1 text-left font-display text-[20px] leading-snug font-semibold text-[#0F172A] hover:text-[#0F766E] transition-colors cursor-pointer"
                      >
                        {course.title}
                      </button>
                    </div>
                    <span className="font-mono text-[15px] font-semibold tabular-nums text-[#0F766E] shrink-0">
                      {pct}%
                    </span>
                  </div>

                  <div className="h-2 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0F766E] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <ul className="divide-y divide-[#F1F4F7]">
                    {course.modules.map((mod) => {
                      const done = enrollment.completedModuleIds.includes(mod.id);
                      return (
                        <li key={mod.id} className="py-2.5 flex items-center justify-between gap-3">
                          <label className="flex items-center gap-3 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={done}
                              onChange={() => onToggleModuleComplete(course.id, mod.id)}
                              className="w-4 h-4 accent-[#0F766E] rounded cursor-pointer shrink-0"
                            />
                            <span
                              className={`text-[13px] truncate ${
                                done ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                              }`}
                            >
                              {mod.title}
                            </span>
                          </label>
                          <span className="font-mono text-[11px] text-[#64748B] tabular-nums shrink-0">
                            {mod.duration}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Saved / bookmarked list */}
      <div>
        <h2 className="font-display text-[22px] font-semibold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
          Saved for Later ({savedCourses.length})
        </h2>
        {savedCourses.length === 0 ? (
          <p className="mt-4 text-[14px] text-[#64748B]">
            Bookmark any course card in the Discover tab to revisit it here.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E2E8F0] bg-white border border-[#E2E8F0] rounded-xl">
            {savedCourses.map((course) => (
              <div
                key={course.id}
                className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#F8F9FB] transition-colors"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="text-left font-medium text-[15px] text-[#0F172A] hover:text-[#0F766E] transition-colors cursor-pointer truncate block max-w-full"
                  >
                    {course.title}
                  </button>
                  <p className="text-[12px] text-[#64748B] mt-0.5">
                    {course.category} · {course.peerName} · {course.credits} cr
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSave(course.id)}
                  aria-label={`Remove ${course.title} from saved`}
                  className="p-2 text-[#0F766E] hover:bg-[#ECFDF5] rounded-md cursor-pointer shrink-0"
                >
                  <Bookmark className="w-4 h-4" fill="currentColor" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
