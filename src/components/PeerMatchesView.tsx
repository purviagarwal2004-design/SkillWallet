import { ArrowRightLeft, Check } from 'lucide-react';
import { PeerCourse, SkillCategory, SwapRequest, UserSkillProfile } from '../types/skillswap';
import { SKILL_CATEGORIES } from '../data/seedData';
import { computePeerMatch, formatDateLabel } from '../utils/matching';

interface PeerMatchesViewProps {
  profile: UserSkillProfile;
  courses: PeerCourse[];
  swapRequests: SwapRequest[];
  onToggleTeachingSkill: (skill: SkillCategory) => void;
  onToggleLearningGoal: (skill: SkillCategory) => void;
  onSelectCourse: (course: PeerCourse) => void;
}

export function PeerMatchesView({
  profile,
  courses,
  swapRequests,
  onToggleTeachingSkill,
  onToggleLearningGoal,
  onSelectCourse,
}: PeerMatchesViewProps) {
  const rankedCourses = [...courses]
    .filter((c) => !c.isUserCreated)
    .map((course) => ({
      course,
      match: computePeerMatch(course, profile),
    }))
    .sort((a, b) => b.match.score - a.match.score);

  const mutualCount = rankedCourses.filter((r) => r.match.score >= 90).length;

  return (
    <section className="panel-enter max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-12">
      {/* Header */}
      <div className="max-w-2xl">
        <h1 className="font-display text-[32px] sm:text-[40px] leading-[1.15] font-semibold text-[#0F172A] text-balance">
          Peer matches built on two-way exchange
        </h1>
        <p className="mt-3 text-[16px] text-[#475569] leading-[1.6]">
          Select the skills you can share and the topics you want to learn. Every match indicator
          below recalculates instantly in your browser based on simulated peer offerings.
        </p>
      </div>

      {/* Interactive skill selector panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
        <div>
          <h2 className="font-sans text-[15px] font-semibold text-[#0F172A]">
            Skills I Can Teach
          </h2>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Choose at least one area where you could guide a classmate.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SKILL_CATEGORIES.map((skill) => {
              const active = profile.teachingSkills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => onToggleTeachingSkill(skill)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer min-h-[40px] ${
                    active
                      ? 'bg-[#0F766E] border-[#0F766E] text-white'
                      : 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {skill}
                </button>
              );
            })}
          </div>
        </div>

        <div className="md:border-l md:border-[#E2E8F0] md:pl-8">
          <h2 className="font-sans text-[15px] font-semibold text-[#0F172A]">
            Skills I Want to Learn
          </h2>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Highlight topics you want to pick up through peer sessions.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SKILL_CATEGORIES.map((skill) => {
              const active = profile.learningGoals.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => onToggleLearningGoal(skill)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer min-h-[40px] ${
                    active
                      ? 'bg-[#0F172A] border-[#0F172A] text-white'
                      : 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {skill}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ranked peer list */}
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <h2 className="font-display text-[24px] font-semibold text-[#0F172A]">
            Ranked Peer Recommendations
          </h2>
          <p className="text-[13px] text-[#64748B] tabular-nums">
            <span className="font-semibold text-[#0F766E]">{mutualCount} mutual</span> of{' '}
            {rankedCourses.length} simulated peer listings
          </p>
        </div>

        <div className="divide-y divide-[#E2E8F0] bg-white border-x border-b border-[#E2E8F0] rounded-b-xl">
          {rankedCourses.map(({ course, match }) => (
            <div
              key={course.id}
              className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-[#F8F9FB] transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#64748B]">
                  <span className="font-semibold text-[#0F172A]">{course.peerName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{course.peerDepartment}</span>
                  <span aria-hidden="true">·</span>
                  <span>{course.format}</span>
                </div>

                <h3 className="mt-1 font-display text-[19px] font-semibold text-[#0F172A]">
                  {course.title}
                </h3>

                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#475569]">
                  <span>
                    Teaches <strong className="text-[#0F172A]">{course.category}</strong>
                  </span>
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
                  <span>
                    Seeks <strong className="text-[#0F172A]">{course.seekingSkill}</strong>
                  </span>
                </div>

                <p className="mt-1.5 text-[13px] text-[#64748B]">{match.explanation}</p>
              </div>

              <div className="flex sm:flex-row lg:flex-col xl:flex-row items-center lg:items-end xl:items-center justify-between gap-4 shrink-0">
                <div className="text-left lg:text-right">
                  <div
                    className={`font-mono text-[22px] font-semibold tabular-nums leading-none ${
                      match.score >= 90
                        ? 'text-[#0F766E]'
                        : match.score >= 70
                          ? 'text-[#92400E]'
                          : 'text-[#475569]'
                    }`}
                  >
                    {match.score}%
                  </div>
                  <div className="mt-1 text-[12px] text-[#64748B] whitespace-nowrap">
                    {match.label}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectCourse(course)}
                  className="px-4 py-2 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  Inspect & Swap
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sent swap proposals */}
      <div>
        <h2 className="font-display text-[22px] font-semibold text-[#0F172A] pb-3 border-b border-[#E2E8F0]">
          Simulated Swap Requests ({swapRequests.length})
        </h2>
        {swapRequests.length === 0 ? (
          <p className="mt-4 text-[14px] text-[#64748B]">
            No swap proposals sent yet. Select any peer above to send a simulated request.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E2E8F0] bg-white border border-[#E2E8F0] rounded-lg">
            {swapRequests.map((req) => (
              <div key={req.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#0F172A]">{req.courseTitle}</p>
                  <p className="mt-0.5 text-[13px] text-[#475569]">
                    With {req.peerName} · Offered {req.offeredSkill} for {req.requestedSkill} ·{' '}
                    <span className="tabular-nums">{formatDateLabel(req.createdAt)}</span>
                  </p>
                  <p className="mt-1 text-[13px] text-[#64748B]">“{req.message}”</p>
                </div>
                <span className="text-[12px] font-medium text-[#0F766E] whitespace-nowrap shrink-0">
                  {req.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
