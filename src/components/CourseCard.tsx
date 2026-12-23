import { Bookmark, Check } from 'lucide-react';
import { PeerCourse } from '../types/skillswap';
import { formatMinutes, MatchBreakdown } from '../utils/matching';
import { MediaFrame } from './MediaFrame';

interface CourseCardProps {
  course: PeerCourse;
  match: MatchBreakdown;
  isSaved: boolean;
  isEnrolled: boolean;
  progressPercent?: number;
  onSelect: (course: PeerCourse) => void;
  onToggleSave: (courseId: string) => void;
}

export function CourseCard({
  course,
  match,
  isSaved,
  isEnrolled,
  progressPercent,
  onSelect,
  onToggleSave,
}: CourseCardProps) {
  return (
    <article className="group bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#94A3B8] hover:shadow-[0_14px_30px_-14px_rgba(15,23,42,0.14)]">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(course)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(course);
          }
        }}
        className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer focus-visible:outline-offset-[-2px]"
      >
        <MediaFrame
          imageUrl={course.imageUrl}
          plateVariant={course.plateVariant}
          category={course.category}
          alt={`${course.title} peer workshop`}
          className="h-full w-full"
        />
      </div>

      <div className="p-5 flex-1 flex flex-col">
        {/* Quiet unboxed metadata line — zero pills */}
        <div className="flex items-center justify-between gap-3 text-[12px] text-[#64748B]">
          <div className="flex items-center gap-1.5 truncate">
            <span className="font-semibold text-[#0F172A]">{course.category}</span>
            <span aria-hidden="true">·</span>
            <span>{course.level}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatMinutes(course.totalMinutes)}</span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(course.id);
            }}
            aria-label={isSaved ? `Remove ${course.title} from saved` : `Save ${course.title}`}
            className={`shrink-0 p-1.5 -mr-1.5 -my-1 rounded-md transition-colors cursor-pointer ${
              isSaved ? 'text-[#0F766E]' : 'text-[#94A3B8] hover:text-[#0F172A]'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Title */}
        <h3 className="mt-2 font-display text-[19px] leading-[1.28] font-semibold text-[#0F172A]">
          <button
            type="button"
            onClick={() => onSelect(course)}
            className="text-left hover:text-[#0F766E] transition-colors cursor-pointer"
          >
            {course.title}
          </button>
        </h3>

        {/* Instructor & reciprocal skill line */}
        <p className="mt-2 text-[13px] text-[#475569] leading-relaxed">
          Led by <span className="font-medium text-[#0F172A]">{course.peerName}</span>
          <span className="text-[#94A3B8]"> · </span>
          Seeks <span className="font-medium text-[#0F172A]">{course.seekingSkill}</span>
        </p>

        {/* Optional live progress display if enrolled */}
        {isEnrolled && typeof progressPercent === 'number' && (
          <div className="mt-4 pt-3 border-t border-[#F1F4F7]">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#0F766E] inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                Enrolled
              </span>
              <span className="font-mono tabular-nums text-[#475569]">{progressPercent}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F766E] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Footer row: Peer match indicator + credit cost */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-[#E2E8F0] text-[12px]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`font-mono font-semibold tabular-nums ${
                match.score >= 90
                  ? 'text-[#0F766E]'
                  : match.score >= 70
                    ? 'text-[#92400E]'
                    : 'text-[#475569]'
              }`}
            >
              {match.score}% match
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
            <span className="text-[#64748B] truncate">{match.label}</span>
          </div>

          <span className="font-mono font-medium tabular-nums text-[#0F172A] whitespace-nowrap shrink-0">
            ₹{course.credits}
          </span>
        </div>
      </div>
    </article>
  );
}
