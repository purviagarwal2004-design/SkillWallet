import { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SkillCategory, StudySession } from '../types/skillswap';
import { SKILL_CATEGORIES } from '../data/seedData';
import { requestStudyAnalytics, StudyAnalyticsResult } from '../services/aiService';
import { formatDateLabel, formatMinutes } from '../utils/matching';

const WEEK_DAYS: StudySession['dayLabel'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKLY_GOAL_MINUTES = 300; // 5 hours target

const SKILL_BAR_COLORS: Record<SkillCategory, string> = {
  Java: '#0F766E',
  'UI/UX': '#0E7490',
  Photography: '#B45309',
  Python: '#1E293B',
  'Media Editing': '#475569',
  '3D Design': '#0D9488',
};

interface StudyAnalyticsPanelProps {
  activeSeconds: number;
  timerRunning: boolean;
  timerSkill: SkillCategory;
  currentDayLabel: StudySession['dayLabel'];
  activeStreak: number;
  learningGoals: SkillCategory[];
  sessions: StudySession[];
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onChangeTimerSkill: (skill: SkillCategory) => void;
  onSaveLiveSession: (label: string) => void;
  onLogQuickSession: (skill: SkillCategory, durationMinutes: number, label: string) => void;
  onDeleteSession: (sessionId: string) => void;
  showCharts?: boolean;
}

function formatClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function StudyAnalyticsPanel({
  activeSeconds,
  timerRunning,
  timerSkill,
  currentDayLabel,
  activeStreak,
  learningGoals,
  sessions,
  onToggleTimer,
  onResetTimer,
  onChangeTimerSkill,
  onSaveLiveSession,
  onLogQuickSession,
  onDeleteSession,
  showCharts = true,
}: StudyAnalyticsPanelProps) {
  const [sessionTitle, setSessionTitle] = useState('');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<StudyAnalyticsResult | null>(null);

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
    sessions.forEach((s) => {
      if (s.dayLabel in map) map[s.dayLabel] += s.durationMinutes;
    });
    // Include currently live elapsed minutes on today's bar preview
    map[currentDayLabel] += Math.floor(activeSeconds / 60);
    return map;
  }, [sessions, currentDayLabel, activeSeconds]);

  const skillTotals = useMemo(() => {
    const map: Record<SkillCategory, number> = {
      Java: 0,
      'UI/UX': 0,
      Photography: 0,
      Python: 0,
      'Media Editing': 0,
      '3D Design': 0,
    };
    sessions.forEach((s) => {
      if (s.skill in map) map[s.skill] += s.durationMinutes;
    });
    map[timerSkill] += Math.floor(activeSeconds / 60);
    return map;
  }, [sessions, timerSkill, activeSeconds]);

  const totalWeeklyMinutes = useMemo(
    () => Object.values(dailyTotals).reduce((sum, m) => sum + m, 0),
    [dailyTotals]
  );

  const activeDaysCount = useMemo(
    () => Object.values(dailyTotals).filter((m) => m > 0).length,
    [dailyTotals]
  );

  const averagePerActiveDay =
    activeDaysCount > 0 ? Math.round(totalWeeklyMinutes / activeDaysCount) : 0;

  const sortedSkills = useMemo(
    () =>
      SKILL_CATEGORIES.map((skill) => ({
        skill,
        minutes: skillTotals[skill],
      })).sort((a, b) => b.minutes - a.minutes),
    [skillTotals]
  );

  const topSkill = sortedSkills[0]?.minutes > 0 ? sortedSkills[0] : null;
  const maxDayMinutes = Math.max(60, ...Object.values(dailyTotals));
  const goalPercent = Math.min(100, Math.round((totalWeeklyMinutes / WEEKLY_GOAL_MINUTES) * 100));

  const handleAnalyzeWithAi = async () => {
    setAiError(null);
    setAiLoading(true);
    try {
      const result = await requestStudyAnalytics({
        totalMinutes: totalWeeklyMinutes,
        activeStreak,
        dailyMinutes: dailyTotals,
        skillMinutes: skillTotals,
        learningGoals,
      });
      setAiAnalysis(result);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to analyze study time right now.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#DEE5E8]">
        <div>
          <h2 className="font-display text-[26px] sm:text-[30px] font-semibold text-[#0B1921]">
            Study Time Analytics
          </h2>
          <p className="mt-1 text-[14px] text-[#64748B]">
            Live on-site timer, weekly focus distribution, and personalized study habit analysis.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleAnalyzeWithAi()}
          disabled={aiLoading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-semibold text-white bg-[#0B1921] hover:bg-[#1E293B] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[42px]"
        >
          {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#5EEAD4]" />}
          {aiLoading ? 'Analyzing habits...' : 'Analyze Study Time with AI'}
        </button>
      </div>

      {/* Live Study Timer + Weekly Goal Strip */}
      <div className="surface-elevated rounded-2xl p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-[#E7F6F3] text-[#0F766E] flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">
              {timerRunning ? 'Tracking active study time' : 'Session timer paused'}
            </p>
            <p className="mt-1 font-mono text-[36px] sm:text-[40px] leading-none font-semibold tabular-nums text-[#0B1921]">
              {formatClock(activeSeconds)}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              value={timerSkill}
              onChange={(e) => onChangeTimerSkill(e.target.value as SkillCategory)}
              aria-label="Study session skill category"
              className="px-3 py-2 text-[13px] font-medium bg-[#FAFBFD] border border-[#CBD5E1] rounded-lg text-[#0B1921] min-h-[42px] cursor-pointer"
            >
              {SKILL_CATEGORIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              placeholder="What are you studying? (optional)"
              aria-label="Study session topic"
              className="flex-1 px-3.5 py-2 text-[13px] bg-[#FAFBFD] border border-[#CBD5E1] rounded-lg text-[#0B1921] placeholder:text-[#94A3B8] min-h-[42px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleTimer}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer min-h-[40px] ${
                timerRunning
                  ? 'bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]'
                  : 'bg-[#0F766E] text-white hover:bg-[#0D5E58]'
              }`}
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {timerRunning ? 'Pause' : 'Start Timer'}
            </button>

            <button
              type="button"
              onClick={() => {
                onSaveLiveSession(sessionTitle.trim() || `${timerSkill} focused study`);
                setSessionTitle('');
              }}
              disabled={activeSeconds < 60}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-[#0B1921] bg-white border border-[#CBD5E1] hover:border-[#0B1921] disabled:opacity-45 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed min-h-[40px]"
            >
              Save Session
            </button>

            <button
              type="button"
              onClick={onResetTimer}
              aria-label="Reset timer"
              className="inline-flex items-center justify-center w-10 h-10 text-[#64748B] hover:text-[#0B1921] hover:bg-[#F1F4F7] rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <div className="sm:ml-auto flex items-center gap-1.5">
              <span className="text-[11px] text-[#64748B] mr-1">Quick log:</span>
              {[15, 25, 45].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() =>
                    onLogQuickSession(
                      timerSkill,
                      mins,
                      sessionTitle.trim() || `${timerSkill} ${mins}m practice`
                    )
                  }
                  className="inline-flex items-center gap-0.5 px-2.5 py-1.5 text-[12px] font-mono font-medium tabular-nums text-[#0F766E] bg-[#E7F6F3] hover:bg-[#D1FAE5] rounded-md transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Compact Analytics KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DEE5E8] rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-[#DEE5E8]">
        <div className="p-5 sm:p-6">
          <p className="text-[12px] font-medium text-[#64748B]">Weekly Study Total</p>
          <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums text-[#0B1921]">
            {formatMinutes(totalWeeklyMinutes)}
          </p>
          <p className="mt-1 text-[12px] text-[#0F766E] tabular-nums">{goalPercent}% of 5h goal</p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#DEE5E8] lg:border-l-0">
          <p className="text-[12px] font-medium text-[#64748B]">Active Days Average</p>
          <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums text-[#0B1921]">
            {averagePerActiveDay} <span className="text-[13px] font-normal text-[#64748B]">min/day</span>
          </p>
          <p className="mt-1 text-[12px] text-[#64748B] tabular-nums">
            {activeDaysCount} of 7 days logged
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-[12px] font-medium text-[#64748B]">Top Focus Skill</p>
          <p className="mt-1.5 font-display text-[22px] font-semibold text-[#0B1921] truncate">
            {topSkill ? topSkill.skill : 'None yet'}
          </p>
          <p className="mt-1 text-[12px] text-[#64748B] tabular-nums">
            {topSkill ? `${formatMinutes(topSkill.minutes)} practiced` : 'Start timer to track'}
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#DEE5E8] lg:border-l-0">
          <p className="text-[12px] font-medium text-[#64748B]">Logged Sessions</p>
          <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums text-[#0F766E]">
            {sessions.length}
          </p>
          <p className="mt-1 text-[12px] text-[#64748B]">Synced to your account</p>
        </div>
      </div>

      {/* AI Study Analysis Card */}
      {aiError && (
        <div role="alert" className="px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#991B1B]">
          {aiError}
        </div>
      )}

      {aiAnalysis && (
        <div className="rounded-2xl bg-[#0C211F] text-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-[#5EEAD4]">
                AI Study Habit Analysis
              </p>
              <h3 className="mt-1 font-display text-[24px] font-semibold text-white">
                {aiAnalysis.headline}
              </h3>
            </div>
            {aiAnalysis.nextSession && (
              <button
                type="button"
                onClick={() => {
                  const matched = SKILL_CATEGORIES.find(
                    (s) => s.toLowerCase() === aiAnalysis.nextSession.skill.toLowerCase()
                  );
                  if (matched) onChangeTimerSkill(matched);
                  setSessionTitle(aiAnalysis.nextSession.goal);
                  if (!timerRunning) onToggleTimer();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-semibold bg-[#14B8A6] hover:bg-[#0D9488] text-[#052E2B] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                Start {aiAnalysis.nextSession.durationMinutes}m {aiAnalysis.nextSession.skill}
              </button>
            )}
          </div>

          <p className="text-[14.5px] text-[#CBD5E1] leading-[1.65] max-w-[70ch]">
            {aiAnalysis.focusSummary}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/15 text-[13px]">
            <div>
              <p className="font-semibold text-[#5EEAD4]">Strongest Habit</p>
              <p className="mt-1 text-[#E2E8F0] leading-relaxed">{aiAnalysis.strongestHabit}</p>
            </div>
            <div>
              <p className="font-semibold text-[#FCD34D]">Balance Recommendation</p>
              <p className="mt-1 text-[#E2E8F0] leading-relaxed">{aiAnalysis.balanceTip}</p>
            </div>
          </div>
        </div>
      )}

      {/* Charts Grid: Daily Minutes Bar Chart + Skill Focus Distribution */}
      {showCharts && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily bar chart */}
        <div className="lg:col-span-7 surface-elevated rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#0F766E]" />
              <h3 className="font-sans text-[15px] font-semibold text-[#0B1921]">
                Daily Study Minutes
              </h3>
            </div>
            <span className="font-mono text-[12px] text-[#64748B] tabular-nums">
              {hoveredDay
                ? `${hoveredDay}: ${dailyTotals[hoveredDay as StudySession['dayLabel']]} min`
                : `Goal: ${WEEKLY_GOAL_MINUTES}m / week`}
            </span>
          </div>

          <div className="mt-8 grid grid-cols-7 gap-2.5 sm:gap-4 items-end h-[190px] pt-6 border-b border-[#DEE5E8] pb-2">
            {WEEK_DAYS.map((day) => {
              const mins = dailyTotals[day];
              const pct = Math.max(mins > 0 ? 6 : 2, Math.round((mins / maxDayMinutes) * 100));
              const isToday = day === currentDayLabel;
              return (
                <button
                  key={day}
                  type="button"
                  onMouseEnter={() => setHoveredDay(day)}
                  onMouseLeave={() => setHoveredDay(null)}
                  onFocus={() => setHoveredDay(day)}
                  onBlur={() => setHoveredDay(null)}
                  aria-label={`${day}: ${mins} study minutes`}
                  className="h-full flex flex-col items-center justify-end gap-2 group cursor-pointer"
                >
                  <span className="font-mono text-[11px] tabular-nums text-[#64748B] group-hover:text-[#0B1921]">
                    {mins}m
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        isToday
                          ? 'bg-[#0F766E]'
                          : mins > 0
                            ? 'bg-[#334155]/75 group-hover:bg-[#0F766E]'
                            : 'bg-[#E2E8F0]'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-2.5 grid grid-cols-7 gap-2.5 sm:gap-4 text-center">
            {WEEK_DAYS.map((day) => (
              <span
                key={day}
                className={`text-[12px] font-medium ${
                  day === currentDayLabel ? 'text-[#0F766E] font-semibold' : 'text-[#64748B]'
                }`}
              >
                {day}
              </span>
            ))}
          </div>
        </div>

        {/* Skill distribution */}
        <div className="lg:col-span-5 surface-elevated rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <h3 className="font-sans text-[15px] font-semibold text-[#0B1921]">
              Time by Skill Discipline
            </h3>
            <p className="mt-1 text-[12px] text-[#64748B]">
              Compare where your practice minutes go each week.
            </p>
          </div>

          <div className="mt-6 space-y-4">
            {sortedSkills.map(({ skill, minutes }) => {
              const pct =
                totalWeeklyMinutes > 0 ? Math.round((minutes / totalWeeklyMinutes) * 100) : 0;
              return (
                <div key={skill}>
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-[#0B1921]">{skill}</span>
                    <span className="font-mono text-[12px] text-[#64748B] tabular-nums">
                      {minutes}m · {pct}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full bg-[#EFF3F4] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: SKILL_BAR_COLORS[skill],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      )}

      {/* Recent sessions ledger */}
      <div>
        <h3 className="font-display text-[20px] font-semibold text-[#0B1921] pb-3 border-b border-[#DEE5E8]">
          Recent Study Sessions ({sessions.length})
        </h3>
        {sessions.length === 0 ? (
          <p className="mt-4 text-[14px] text-[#64748B]">
            No sessions logged yet. Start the timer above or use the +15m / +25m / +45m quick log
            buttons to populate your study timeline.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto bg-white border border-[#DEE5E8] rounded-xl">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-[#DEE5E8] text-[12px] font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Day</th>
                  <th className="py-3 px-4">Skill</th>
                  <th className="py-3 px-4">Session Focus</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4 w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F4F7] text-[13.5px]">
                {sessions.slice(0, 12).map((s) => (
                  <tr key={s.id} className="hover:bg-[#FAFBFD]">
                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                      {s.dayLabel} · {formatDateLabel(s.date)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#0B1921]">{s.skill}</td>
                    <td className="py-3 px-4 text-[#41525D]">{s.label}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#0F766E]">
                      {s.durationMinutes} min
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteSession(s.id)}
                        aria-label={`Delete ${s.label}`}
                        className="p-1.5 text-[#94A3B8] hover:text-[#DC2626] rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
