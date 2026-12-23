import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  EnrolledCourse,
  PeerCourse,
  SkillCategory,
  StreakDay,
  StudySession,
  WalletTransaction,
} from '../types/skillswap';
import { SKILL_CATEGORIES } from '../data/seedData';
import { computeActiveStreak, formatMinutes } from '../utils/matching';
import { StudyAnalyticsPanel } from './StudyAnalyticsPanel';
import { ProgressStreakView } from './ProgressStreakView';
import { WalletView } from './WalletView';

export type AnalyticsSubTab = 'overview' | 'streaks' | 'wallet';

const WEEK_DAYS: StudySession['dayLabel'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAILY_TARGET_MINUTES = 45;
const WEEKLY_GOAL_MINUTES = 300;

const SKILL_RING_COLORS: Record<SkillCategory, string> = {
  Java: '#0F766E',
  'UI/UX': '#0E7490',
  Photography: '#B45309',
  Python: '#1E293B',
  'Media Editing': '#64748B',
  '3D Design': '#14B8A6',
};

interface StudentAnalyticsViewProps {
  subTab: AnalyticsSubTab;
  onChangeSubTab: (tab: AnalyticsSubTab) => void;
  xp: number;
  streakDays: StreakDay[];
  currentDayIndex: number;
  checkedInToday: boolean;
  learningGoals: SkillCategory[];
  courses: PeerCourse[];
  enrollments: EnrolledCourse[];
  savedCourseIds: string[];
  mutualMatchCount: number;
  walletBalance: number;
  transactions: WalletTransaction[];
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
  onAddDemoCredits: (amount: number) => void;
  onOpenArena: () => void;
  currentUserId: string;
  onEarnFromTeaching: (course: PeerCourse) => void;
  onDeleteHostedCourse: (courseId: string) => void;
  onOpenOfferModal: () => void;
}

function estimateRemainingMinutes(totalMinutes: number, totalModules: number, completed: number): number {
  if (totalModules <= 0) return 0;
  const remainingRatio = Math.max(0, (totalModules - completed) / totalModules);
  return Math.round(totalMinutes * remainingRatio);
}

export function StudentAnalyticsView({
  subTab,
  onChangeSubTab,
  xp,
  streakDays,
  currentDayIndex,
  checkedInToday,
  learningGoals,
  courses,
  enrollments,
  savedCourseIds,
  mutualMatchCount,
  walletBalance,
  transactions,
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
  onAddDemoCredits,
  onOpenArena,
  currentUserId,
  onEarnFromTeaching,
  onDeleteHostedCourse,
  onOpenOfferModal,
}: StudentAnalyticsViewProps) {
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<SkillCategory | null>(null);

  const streakCount = computeActiveStreak(streakDays, currentDayIndex);
  const currentDayLabel = (streakDays[currentDayIndex]?.dayLabel || 'Mon') as StudySession['dayLabel'];

  const dailyTotals = useMemo(() => {
    const map: Record<StudySession['dayLabel'], number> = {
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
      Sun: 0,
    };
    studySessions.forEach((s) => {
      if (s.dayLabel in map) map[s.dayLabel] += s.durationMinutes;
    });
    map[currentDayLabel] += Math.floor(activeSeconds / 60);
    return map;
  }, [studySessions, currentDayLabel, activeSeconds]);

  const skillTotals = useMemo(() => {
    const map: Record<SkillCategory, number> = {
      Java: 0,
      'UI/UX': 0,
      Photography: 0,
      Python: 0,
      'Media Editing': 0,
      '3D Design': 0,
    };
    studySessions.forEach((s) => {
      if (s.skill in map) map[s.skill] += s.durationMinutes;
    });
    map[timerSkill] += Math.floor(activeSeconds / 60);
    return map;
  }, [studySessions, timerSkill, activeSeconds]);

  const totalWeeklyMinutes = useMemo(
    () => Object.values(dailyTotals).reduce((sum, m) => sum + m, 0),
    [dailyTotals]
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

  const totalCompletedModules = enrolledItems.reduce(
    (sum, item) => sum + item.enrollment.completedModuleIds.length,
    0
  );
  const totalAssignedModules = enrolledItems.reduce(
    (sum, item) => sum + item.course.modules.length,
    0
  );
  const moduleCompletionPct =
    totalAssignedModules > 0
      ? Math.round((totalCompletedModules / totalAssignedModules) * 100)
      : 0;

  const quizzesCompleted = useMemo(
    () => transactions.filter((t) => t.label.startsWith('Quiz Challenge:')).length,
    [transactions]
  );

  // Transparent Readiness & Consistency Score (0 - 100)
  const readiness = useMemo(() => {
    const studyPart = Math.min(35, Math.round((totalWeeklyMinutes / WEEKLY_GOAL_MINUTES) * 35));
    const streakPart = Math.min(25, Math.round((streakCount / 5) * 25));
    const coursePart = Math.min(25, Math.round((moduleCompletionPct / 100) * 25));
    const communityPart = Math.min(15, (mutualMatchCount > 0 ? 10 : 0) + Math.min(5, quizzesCompleted * 5));
    const score = studyPart + streakPart + coursePart + communityPart;
    const status =
      score >= 80
        ? 'High Momentum'
        : score >= 55
          ? 'Steady Progress'
          : score >= 30
            ? 'Building Rhythm'
            : 'Getting Started';
    return {
      score,
      status,
      breakdown: [
        { label: 'Weekly Study Time', value: studyPart, max: 35, detail: `${formatMinutes(totalWeeklyMinutes)} / 5h` },
        { label: 'Active Streak Days', value: streakPart, max: 25, detail: `${streakCount} / 5 days` },
        { label: 'Course Completion', value: coursePart, max: 25, detail: `${moduleCompletionPct}% modules` },
        { label: 'Matches & Quizzes', value: communityPart, max: 15, detail: `${mutualMatchCount} matches · ${quizzesCompleted} quiz` },
      ],
    };
  }, [totalWeeklyMinutes, streakCount, moduleCompletionPct, mutualMatchCount, quizzesCompleted]);

  // SVG Radial Score Ring math
  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - readiness.score / 100);

  // SVG Weekly Trend Line/Area chart math
  const chartW = 560;
  const chartH = 190;
  const padL = 34;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const maxY = Math.max(60, DAILY_TARGET_MINUTES + 15, ...WEEK_DAYS.map((d) => dailyTotals[d] + 10));

  const trendPoints = WEEK_DAYS.map((day, idx) => {
    const mins = dailyTotals[day];
    const x = padL + (idx / (WEEK_DAYS.length - 1)) * innerW;
    const y = padT + innerH - (mins / maxY) * innerH;
    return { day, mins, x, y, idx };
  });

  const linePath = trendPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${trendPoints[trendPoints.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${trendPoints[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;
  const targetY = padT + innerH - (DAILY_TARGET_MINUTES / maxY) * innerH;

  // SVG Skill Donut Ring math
  const donutRadius = 54;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const skillSegments = useMemo(() => {
    const sorted = SKILL_CATEGORIES.map((skill) => ({
      skill,
      minutes: skillTotals[skill],
      color: SKILL_RING_COLORS[skill],
    })).sort((a, b) => b.minutes - a.minutes);

    let accumulated = 0;
    return sorted.map((item) => {
      const ratio = totalWeeklyMinutes > 0 ? item.minutes / totalWeeklyMinutes : 0;
      const pct = Math.round(ratio * 100);
      const length = ratio * donutCircumference;
      const offset = -accumulated;
      accumulated += length;
      return { ...item, pct, length, offset };
    });
  }, [skillTotals, totalWeeklyMinutes, donutCircumference]);

  const activePoint = hoveredDayIdx !== null ? trendPoints[hoveredDayIdx] : null;
  const highlightedSkill = selectedSkill
    ? skillSegments.find((s) => s.skill === selectedSkill)
    : skillSegments[0]?.minutes > 0
      ? skillSegments[0]
      : null;

  return (
    <section className="panel-enter max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-10">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#DEE5E8]">
        <div className="max-w-2xl">
          <h1 className="font-display text-[32px] sm:text-[42px] leading-[1.1] font-semibold text-[#0B1921] text-balance">
            Student Analytics &amp; Progress
          </h1>
          <p className="mt-3 text-[15.5px] text-[#41525D] leading-[1.6]">
            Monitor study consistency, track focus distribution across disciplines, check off peer
            course modules, and manage your ₹ Rupees &amp; Points ledger.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-[#E8EEF1] rounded-xl self-start"
          role="tablist"
          aria-label="Analytics sections"
        >
          {(
            [
              { id: 'overview', label: 'Study Analytics' },
              { id: 'streaks', label: 'Streaks & Courses' },
              { id: 'wallet', label: '₹ Wallet & Earn' },
            ] as { id: AnalyticsSubTab; label: string }[]
          ).map((tab) => {
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeSubTab(tab.id)}
                className={`px-3.5 py-2 text-[13px] font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer min-h-[38px] ${
                  isActive
                    ? 'bg-white text-[#0B1921] shadow-sm'
                    : 'text-[#475569] hover:text-[#0B1921]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'overview' && (
        <div className="space-y-10">
          {/* Top Analytical Row: Readiness Score Ring + Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 surface-elevated rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-[144px] h-[144px] shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 140 140"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label={`Student readiness score ${readiness.score} out of 100`}
                >
                  <circle
                    cx="70"
                    cy="70"
                    r={ringRadius}
                    fill="none"
                    stroke="#E8EEF1"
                    strokeWidth="12"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={ringRadius}
                    fill="none"
                    stroke="#0F766E"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-[32px] leading-none font-semibold tabular-nums text-[#0B1921]">
                    {readiness.score}
                  </span>
                  <span className="mt-1 text-[11px] font-medium text-[#64748B]">of 100</span>
                </div>
              </div>

              <div className="min-w-0 text-center sm:text-left">
                <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0F766E]">
                  <Activity className="w-3.5 h-3.5" />
                  Readiness &amp; Consistency
                </p>
                <h2 className="mt-1.5 font-display text-[24px] font-semibold text-[#0B1921]">
                  {readiness.status}
                </h2>
                <p className="mt-1.5 text-[13px] text-[#64748B] leading-relaxed">
                  Weighted from your weekly study time, streak continuity, course progress, and
                  completed AI quizzes.
                </p>
                <button
                  type="button"
                  onClick={onOpenArena}
                  className="mt-3.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] hover:text-[#0D5E58] cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" />
                  Boost via Skill Quizzes
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 surface-elevated rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#0F766E]" />
                  <h3 className="font-sans text-[15px] font-semibold text-[#0B1921]">
                    Score Composition Breakdown
                  </h3>
                </div>
                <span className="font-mono text-[12px] text-[#64748B] tabular-nums">
                  {readiness.score} / 100 pts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                {readiness.breakdown.map((item) => {
                  const pct = Math.round((item.value / item.max) * 100);
                  return (
                    <div key={item.label}>
                      <div className="flex items-baseline justify-between gap-2 text-[13px]">
                        <span className="font-medium text-[#0B1921]">{item.label}</span>
                        <span className="font-mono text-[12px] tabular-nums text-[#0F766E] font-semibold">
                          {item.value}/{item.max}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full bg-[#EFF3F4] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0F766E] rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[11.5px] text-[#64748B] tabular-nums">{item.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Primary Visualization Row: Weekly Trend SVG Area/Line + Skill Focus Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Weekly trend line + area chart */}
            <div className="lg:col-span-7 surface-elevated rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#0F766E]" />
                  <h3 className="font-sans text-[15px] font-semibold text-[#0B1921]">
                    Weekly Focus Trend vs. Daily Target
                  </h3>
                </div>
                <span className="font-mono text-[12px] text-[#64748B] tabular-nums">
                  {activePoint
                    ? `${activePoint.day}: ${activePoint.mins} min (target ${DAILY_TARGET_MINUTES}m)`
                    : `Daily target: ${DAILY_TARGET_MINUTES}m`}
                </span>
              </div>

              <div className="mt-5 w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full h-auto min-w-[340px]"
                  role="img"
                  aria-label="Weekly study minutes line chart compared against 45-minute daily target"
                >
                  <defs>
                    <linearGradient id="skillswapAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0F766E" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#0F766E" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal grid guide lines */}
                  {[0, 0.5, 1].map((frac) => {
                    const gy = padT + innerH * (1 - frac);
                    const val = Math.round(maxY * frac);
                    return (
                      <g key={frac}>
                        <line
                          x1={padL}
                          x2={chartW - padR}
                          y1={gy}
                          y2={gy}
                          stroke="#E8EEF1"
                          strokeWidth="1"
                        />
                        <text
                          x={padL - 8}
                          y={gy + 4}
                          textAnchor="end"
                          className="fill-[#64748B] text-[10px] font-mono"
                        >
                          {val}m
                        </text>
                      </g>
                    );
                  })}

                  {/* Dashed daily goal target line */}
                  <line
                    x1={padL}
                    x2={chartW - padR}
                    y1={targetY}
                    y2={targetY}
                    stroke="#B45309"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />
                  <text
                    x={chartW - padR}
                    y={targetY - 5}
                    textAnchor="end"
                    className="fill-[#92400E] text-[10px] font-mono font-medium"
                  >
                    Goal {DAILY_TARGET_MINUTES}m
                  </text>

                  {/* Area + trend line */}
                  <path d={areaPath} fill="url(#skillswapAreaGrad)" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#0F766E"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />

                  {/* Interactive data points */}
                  {trendPoints.map((pt) => {
                    const isToday = pt.day === currentDayLabel;
                    const isHovered = hoveredDayIdx === pt.idx;
                    return (
                      <g key={pt.day}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? 6 : isToday ? 5 : 4}
                          fill={isToday ? '#0F766E' : '#FFFFFF'}
                          stroke="#0F766E"
                          strokeWidth="2.5"
                          className="cursor-pointer transition-all"
                          onMouseEnter={() => setHoveredDayIdx(pt.idx)}
                          onMouseLeave={() => setHoveredDayIdx(null)}
                        />
                        {/* Larger invisible touch target */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={16}
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredDayIdx(pt.idx)}
                          onMouseLeave={() => setHoveredDayIdx(null)}
                          onClick={() => setHoveredDayIdx(pt.idx)}
                        />
                        <text
                          x={pt.x}
                          y={chartH - 8}
                          textAnchor="middle"
                          className={`text-[11px] font-sans ${
                            isToday ? 'fill-[#0F766E] font-semibold' : 'fill-[#64748B]'
                          }`}
                        >
                          {pt.day}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Skill Focus Donut Ring */}
            <div className="lg:col-span-5 surface-elevated rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div>
                <h3 className="font-sans text-[15px] font-semibold text-[#0B1921]">
                  Skill Focus Distribution
                </h3>
                <p className="mt-1 text-[12px] text-[#64748B]">
                  Hover or tap any discipline to inspect its share of weekly study time.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="relative w-[138px] h-[138px] shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                    <circle
                      cx="70"
                      cy="70"
                      r={donutRadius}
                      fill="none"
                      stroke="#E8EEF1"
                      strokeWidth="16"
                    />
                    {totalWeeklyMinutes > 0 &&
                      skillSegments.map((seg) =>
                        seg.minutes > 0 ? (
                          <circle
                            key={seg.skill}
                            cx="70"
                            cy="70"
                            r={donutRadius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={selectedSkill === seg.skill ? 20 : 16}
                            strokeDasharray={`${seg.length} ${donutCircumference - seg.length}`}
                            strokeDashoffset={seg.offset}
                            className="cursor-pointer transition-all duration-200"
                            onMouseEnter={() => setSelectedSkill(seg.skill)}
                            onMouseLeave={() => setSelectedSkill(null)}
                            onClick={() =>
                              setSelectedSkill((prev) => (prev === seg.skill ? null : seg.skill))
                            }
                          />
                        ) : null
                      )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="font-mono text-[20px] font-semibold tabular-nums leading-none text-[#0B1921]">
                      {highlightedSkill ? `${highlightedSkill.pct}%` : '0%'}
                    </span>
                    <span className="mt-1 text-[10.5px] font-medium text-[#64748B] truncate max-w-[82px]">
                      {highlightedSkill ? highlightedSkill.skill : 'No data'}
                    </span>
                  </div>
                </div>

                <ul className="flex-1 w-full space-y-2 text-[12.5px]">
                  {skillSegments.map((seg) => {
                    const active = selectedSkill === seg.skill;
                    return (
                      <li key={seg.skill}>
                        <button
                          type="button"
                          onMouseEnter={() => setSelectedSkill(seg.skill)}
                          onMouseLeave={() => setSelectedSkill(null)}
                          onClick={() =>
                            setSelectedSkill((prev) => (prev === seg.skill ? null : seg.skill))
                          }
                          className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                            active ? 'bg-[#EFF3F4]' : 'hover:bg-[#FAFBFD]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: seg.color }}
                              aria-hidden="true"
                            />
                            <span className="text-[#0B1921] font-medium truncate">{seg.skill}</span>
                          </span>
                          <span className="font-mono tabular-nums text-[#64748B] shrink-0">
                            {seg.minutes}m · {seg.pct}%
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>

          {/* Course Completion Velocity Matrix */}
          <div className="surface-elevated rounded-2xl p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#DEE5E8]">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#0F766E]" />
                <h3 className="font-sans text-[15px] font-semibold text-[#0B1921]">
                  Course Completion Velocity
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onChangeSubTab('streaks')}
                className="text-[13px] font-medium text-[#0F766E] hover:text-[#0D5E58] cursor-pointer"
              >
                Open module checklists →
              </button>
            </div>

            {enrolledItems.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-[14px] text-[#64748B]">
                  Enroll in any peer workshop to track estimated time remaining and completion pace.
                </p>
                <button
                  type="button"
                  onClick={onBrowseCatalog}
                  className="mt-4 px-4 py-2 text-[13px] font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                >
                  Browse Workshops
                </button>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[#F1F4F7]">
                {enrolledItems.map(({ enrollment, course }) => {
                  const doneCount = enrollment.completedModuleIds.length;
                  const totalCount = course.modules.length;
                  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
                  const remainingMins = estimateRemainingMinutes(
                    course.totalMinutes,
                    totalCount,
                    doneCount
                  );
                  return (
                    <div
                      key={course.id}
                      className="py-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                    >
                      <div className="md:col-span-5 min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course)}
                          className="text-left font-medium text-[14.5px] text-[#0B1921] hover:text-[#0F766E] transition-colors cursor-pointer truncate block max-w-full"
                        >
                          {course.title}
                        </button>
                        <p className="mt-0.5 text-[12px] text-[#64748B]">
                          {course.category} · {course.peerName}
                        </p>
                      </div>

                      <div className="md:col-span-4 flex items-center gap-3">
                        <div className="flex-1 h-2 bg-[#EFF3F4] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0F766E] rounded-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[12px] font-semibold tabular-nums text-[#0F766E] w-10 text-right">
                          {pct}%
                        </span>
                      </div>

                      <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-4 text-[12.5px] text-[#64748B] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" />
                          {doneCount}/{totalCount}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {remainingMins > 0 ? `${formatMinutes(remainingMins)} left` : 'Complete'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Study Timer, KPIs, Gemini AI Analysis & Sessions Table (charts hidden to avoid duplication) */}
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
            showCharts={false}
          />
        </div>
      )}

      {subTab === 'streaks' && (
        <ProgressStreakView
          xp={xp}
          streakDays={streakDays}
          currentDayIndex={currentDayIndex}
          checkedInToday={checkedInToday}
          learningGoals={learningGoals}
          courses={courses}
          enrollments={enrollments}
          savedCourseIds={savedCourseIds}
          studySessions={studySessions}
          activeSeconds={activeSeconds}
          timerRunning={timerRunning}
          timerSkill={timerSkill}
          onToggleTimer={onToggleTimer}
          onResetTimer={onResetTimer}
          onChangeTimerSkill={onChangeTimerSkill}
          onSaveLiveSession={onSaveLiveSession}
          onLogQuickSession={onLogQuickSession}
          onDeleteSession={onDeleteSession}
          onDailyCheckIn={onDailyCheckIn}
          onSimulateNextDay={onSimulateNextDay}
          onToggleModuleComplete={onToggleModuleComplete}
          onSelectCourse={onSelectCourse}
          onToggleSave={onToggleSave}
          onBrowseCatalog={onBrowseCatalog}
          showStudyPanel={false}
          embedded
        />
      )}

      {subTab === 'wallet' && (
        <WalletView
          balance={walletBalance}
          xp={xp}
          transactions={transactions}
          hostedCourses={courses.filter(
            (c) => c.ownerId === currentUserId || c.isUserCreated
          )}
          onAddDemoCredits={onAddDemoCredits}
          onEarnFromTeaching={onEarnFromTeaching}
          onDeleteHostedCourse={onDeleteHostedCourse}
          onOpenOfferModal={onOpenOfferModal}
          onBrowseCatalog={onBrowseCatalog}
          onOpenQuizzes={onOpenArena}
        />
      )}
    </section>
  );
}
