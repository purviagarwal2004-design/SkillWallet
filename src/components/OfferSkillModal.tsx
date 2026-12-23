import { FormEvent, useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { CourseModule, PeerCourse, PlateVariant, SkillCategory, SkillLevel } from '../types/skillswap';
import { SKILL_CATEGORIES } from '../data/seedData';
import { requestSyllabusDraft } from '../services/aiService';

interface OfferSkillModalProps {
  defaultPeerName: string;
  onClose: () => void;
  onCreateCourse: (course: PeerCourse) => void;
}

const IMAGE_BY_CATEGORY: Record<SkillCategory, { imageUrl?: string; plateVariant?: PlateVariant }> = {
  Java: { imageUrl: '/src/assets/images/skill_java_code_1798031306253.jpg' },
  'UI/UX': { imageUrl: '/src/assets/images/skill_ui_design_1798031306363.jpg' },
  Photography: { imageUrl: '/src/assets/images/skill_photography_1798031306441.jpg' },
  Python: { imageUrl: '/src/assets/images/skill_python_data_1798031307631.jpg' },
  'Media Editing': { plateVariant: 'timeline' },
  '3D Design': { imageUrl: '/src/assets/images/skill_media_3d_1798031306455.jpg' },
};

const DEFAULT_MODULES: CourseModule[] = [
  {
    id: 'u1',
    title: 'Core Concepts & Peer Context',
    duration: '45 min',
    summary: 'Walk through the mental model and common campus pitfalls.',
  },
  {
    id: 'u2',
    title: 'Hands-On Guided Exercise',
    duration: '45 min',
    summary: 'Work through a realistic assignment scenario together.',
  },
  {
    id: 'u3',
    title: 'Critique, Questions & Next Steps',
    duration: '45 min',
    summary: 'Review work and share references for independent practice.',
  },
];

export function OfferSkillModal({
  defaultPeerName,
  onClose,
  onCreateCourse,
}: OfferSkillModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Java');
  const [seekingSkill, setSeekingSkill] = useState<SkillCategory>('Photography');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [format, setFormat] = useState<'In-Person Studio' | 'Campus Library' | 'Live Screen Share'>('Campus Library');
  const [credits, setCredits] = useState(25);
  const [description, setDescription] = useState('');
  const [outcome, setOutcome] = useState('');
  const [modules, setModules] = useState<CourseModule[]>(DEFAULT_MODULES);
  const [drafting, setDrafting] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleAiDraft = async () => {
    setAiError(null);
    if (title.trim().length < 3) {
      setAiError('Enter a workshop title first so AI can draft a matching syllabus.');
      return;
    }
    setDrafting(true);
    try {
      const draft = await requestSyllabusDraft({ title: title.trim(), category, level });
      if (draft.description) setDescription(draft.description);
      if (draft.outcome) setOutcome(draft.outcome);
      if (Array.isArray(draft.modules) && draft.modules.length > 0) {
        setModules(
          draft.modules.slice(0, 6).map((m, i) => ({
            id: `ai-m${i + 1}`,
            title: String(m.title || `Module ${i + 1}`),
            duration: String(m.duration || '45 min'),
            summary: String(m.summary || ''),
          }))
        );
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to draft syllabus right now.');
    } finally {
      setDrafting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    const media = IMAGE_BY_CATEGORY[category];
    const newCourse: PeerCourse = {
      id: `crs-user-${Date.now()}`,
      title: title.trim(),
      category,
      seekingSkill,
      peerName: defaultPeerName,
      peerDepartment: 'Student Peer Host',
      peerYear: 'Member Listing',
      level,
      format,
      sessionCount: modules.length,
      totalMinutes: modules.length * 45,
      credits: Math.max(10, Math.min(200, Number(credits) || 25)),
      rating: 5.0,
      description: description.trim(),
      outcome:
        outcome.trim() || `Complete a guided mini-project demonstrating practical ${category} fundamentals.`,
      imageUrl: media.imageUrl,
      plateVariant: media.plateVariant,
      isUserCreated: true,
      modules,
    };

    onCreateCourse(newCourse);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F172A]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-skill-title"
      onClick={onClose}
    >
      <div
        className="panel-enter relative w-full max-w-[620px] max-h-[90vh] bg-white rounded-2xl border border-[#E2E8F0] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-[#E2E8F0]">
          <h2 id="offer-skill-title" className="font-display text-[22px] font-semibold text-[#0F172A]">
            Offer a Peer Skill
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F4F7] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-[#475569]">
              Publishing earns <span className="font-mono font-semibold text-[#0F766E]">+₹30</span>{' '}
              and <span className="font-mono font-semibold text-[#92400E]">+40 pts</span>. Each
              student taught earns <span className="font-mono font-semibold text-[#0F766E]">+₹{Math.max(10, Math.min(200, Number(credits) || 25))}</span> &amp; <span className="font-mono font-semibold text-[#92400E]">+35 pts</span>.
            </p>
            <button
              type="button"
              onClick={() => void handleAiDraft()}
              disabled={drafting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-[#0F766E] bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#A7F3D0] rounded-md transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {drafting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {drafting ? 'Drafting...' : 'Draft Syllabus with AI'}
            </button>
          </div>

          {aiError && (
            <div role="alert" className="px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[12px] text-[#991B1B]">
              {aiError}
            </div>
          )}

          <div>
            <label htmlFor="offer-title" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
              Workshop Title
            </label>
            <input
              id="offer-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Debugging Java Collections for Lab Exams"
              required
              className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="offer-cat" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                Skill You Teach
              </label>
              <select
                id="offer-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="w-full px-3 py-2.5 text-[14px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A]"
              >
                {SKILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="offer-seek" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                Skill You Want in Return
              </label>
              <select
                id="offer-seek"
                value={seekingSkill}
                onChange={(e) => setSeekingSkill(e.target.value as SkillCategory)}
                className="w-full px-3 py-2.5 text-[14px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A]"
              >
                {SKILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="offer-level" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                Level
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full px-3 py-2.5 text-[14px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Applied">Applied</option>
              </select>
            </div>
            <div>
              <label htmlFor="offer-format" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                Format
              </label>
              <select
                id="offer-format"
                value={format}
                onChange={(e) =>
                  setFormat(
                    e.target.value as 'In-Person Studio' | 'Campus Library' | 'Live Screen Share'
                  )
                }
                className="w-full px-3 py-2.5 text-[14px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A]"
              >
                <option value="Campus Library">Campus Library</option>
                <option value="In-Person Studio">In-Person Studio</option>
                <option value="Live Screen Share">Live Screen Share</option>
              </select>
            </div>
            <div>
              <label htmlFor="offer-credits" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                Session Fee (₹)
              </label>
              <input
                id="offer-credits"
                type="number"
                min={10}
                max={200}
                step={5}
                value={credits}
                onChange={(e) => setCredits(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-[14px] font-mono tabular-nums bg-white border border-[#CBD5E1] rounded-md text-[#0F172A]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="offer-desc" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
              Session Overview
            </label>
            <textarea
              id="offer-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize what classmates will practice during the sessions..."
              className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          <div>
            <label htmlFor="offer-outcome" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
              Practical Outcome (optional)
            </label>
            <input
              id="offer-outcome"
              type="text"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="e.g., Leave with a working starter project and study checklist"
              className="w-full px-3.5 py-2.5 text-[14px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] hover:text-[#0F172A] rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors cursor-pointer min-h-[42px]"
            >
              Publish Offering
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
