import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Loader2,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { NavTab } from '../types/skillswap';
import { requestMiraVoice, requestStudyCoach } from '../services/aiService';

export const MIRA_AVATAR_URL = '/src/assets/images/guide_mira_avatar_1798032341810.jpg';

interface GuideStep {
  id: string;
  title: string;
  message: string;
  instruction: string;
  targetTab?: NavTab;
  actionLabel?: string;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'welcome',
    title: 'Hi! I am Mira, your SkillSwap guide',
    message:
      'Welcome to SkillSwap — a friendly learning community where students share what they know and learn something new from classmates.',
    instruction:
      'You can teach one topic like Java or design, and learn Python, photography, media editing, or 3D design in return. Tap Listen to hear my real voice!',
  },
  {
    id: 'discover',
    title: '1. Discover Peer Workshops',
    message:
      'Start on Discover to browse student-led workshops across six coding and creative topics.',
    instruction:
      'Search by keyword or filter by topic. Bookmark favorites or open any card to inspect its syllabus, enroll with credits, or send a swap proposal.',
    targetTab: 'discover',
    actionLabel: 'Go to Discover',
  },
  {
    id: 'matches',
    title: '2. Find Two-Way Peer Matches',
    message:
      'In Matches, choose the skills you can teach and the subjects you want to learn next.',
    instruction:
      'SkillSwap calculates compatibility scores instantly so you can spot classmates who want the exact skill you offer.',
    targetTab: 'matches',
    actionLabel: 'Open Peer Matches',
  },
  {
    id: 'analytics',
    title: '3. Study Time Analytics System',
    message:
      'Your Analytics dashboard tracks how many minutes you study on SkillSwap and analyzes your weekly habits.',
    instruction:
      'Run the live focus timer, log practice blocks, view donut and trend charts, and click Analyze with AI to get personalized study tips.',
    targetTab: 'analytics',
    actionLabel: 'Open Analytics',
  },
  {
    id: 'arena',
    title: '4. Your Quizzes & Badges',
    message:
      'Learning is more fun as a challenge! Tap your name tab in the top bar to play AI-generated quick quizzes across any topic.',
    instruction:
      'Pick a skill and difficulty, answer four fast questions, earn bonus XP and swap credits, and unlock shiny achievement badges.',
    targetTab: 'arena',
    actionLabel: 'Open My Quizzes',
  },
  {
    id: 'ai',
    title: '5. AI Studio & Offering Skills',
    message:
      'Visit AI Studio anytime to ask the Study Coach questions or plan your next peer exchange.',
    instruction:
      'When you feel confident in a topic, tap Offer a Skill in the top bar to publish your own workshop and earn rewards!',
    targetTab: 'ai',
    actionLabel: 'Open AI Studio',
  },
];

interface VirtualGuideProps {
  studentName: string;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onNavigateTab: (tab: NavTab) => void;
}

export function VirtualGuide({
  studentName,
  isOpen,
  onOpen,
  onClose,
  onNavigateTab,
}: VirtualGuideProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [voiceHint, setVoiceHint] = useState<string | null>(null);

  // Ask Mira quick Q&A right inside the guide bubble
  const [quickAsk, setQuickAsk] = useState('');
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickReply, setQuickReply] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const firstName = studentName.split(' ')[0] || 'friend';
  const currentStep = GUIDE_STEPS[stepIdx];

  const stopAllAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState('idle');
  }, []);

  useEffect(() => {
    return () => stopAllAudio();
  }, [stopAllAudio]);

  const fallbackBrowserSpeak = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceState('idle');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.96;
    utterance.pitch = 1.06;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith('en') &&
          /female|samantha|victoria|karen|zira|aria|google us english/i.test(v.name)
      ) || voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferred) utterance.voice = preferred;
    utterance.onend = () => setVoiceState('idle');
    utterance.onerror = () => setVoiceState('idle');
    setVoiceState('playing');
    window.speechSynthesis.speak(utterance);
  }, []);

  const speakText = useCallback(
    async (text: string) => {
      stopAllAudio();
      setVoiceHint(null);
      setVoiceState('loading');
      try {
        const { audioUrl } = await requestMiraVoice(text);
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.onended = () => setVoiceState('idle');
        audio.onerror = () => {
          setVoiceHint('Using browser voice fallback.');
          fallbackBrowserSpeak(text);
        };
        await audio.play();
        setVoiceState('playing');
      } catch {
        setVoiceHint('Using device voice.');
        fallbackBrowserSpeak(text);
      }
    },
    [stopAllAudio, fallbackBrowserSpeak]
  );

  const getStepNarration = useCallback(
    (idx: number) => {
      const s = GUIDE_STEPS[idx];
      const prefix = idx === 0 ? `Hello ${firstName}! ` : '';
      return `${prefix}${s.title}. ${s.message} ${s.instruction}`;
    },
    [firstName]
  );

  // When autoSpeak is enabled by the student, smoothly narrate each new step
  useEffect(() => {
    if (!isOpen || !autoSpeak) return;
    void speakText(getStepNarration(stepIdx));
  }, [stepIdx, isOpen, autoSpeak, speakText, getStepNarration]);

  const handleToggleVoice = () => {
    if (voiceState === 'playing' || voiceState === 'loading') {
      stopAllAudio();
      setAutoSpeak(false);
      return;
    }
    setAutoSpeak(true);
    const text = quickReply ? quickReply : getStepNarration(stepIdx);
    void speakText(text);
  };

  const handleQuickAsk = async (e: FormEvent) => {
    e.preventDefault();
    const q = quickAsk.trim();
    if (q.length < 3) return;
    setQuickLoading(true);
    setVoiceHint(null);
    try {
      const { reply } = await requestStudyCoach({
        question: `Answer in 2 short warm sentences as Mira the friendly student guide: ${q}`,
        focusSkill: 'General',
        enrolledTitles: [],
      });
      setQuickReply(reply);
      setQuickAsk('');
      if (autoSpeak) {
        void speakText(reply.slice(0, 480));
      }
    } catch {
      setQuickReply('I had trouble answering just now. Try asking again in a moment!');
    } finally {
      setQuickLoading(false);
    }
  };

  const handleClose = () => {
    stopAllAudio();
    setAutoSpeak(false);
    onClose();
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open Mira, your virtual SkillSwap guide with voice"
        className="fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full bg-white border border-[#CBD5E1] shadow-[0_14px_34px_-12px_rgba(11,25,33,0.28)] hover:border-[#0F766E] transition-all duration-200 cursor-pointer hover:-translate-y-0.5"
      >
        <div className="w-10 h-10 rounded-full overflow-hidden bg-[#E7F6F3] border border-[#0F766E]/25 shrink-0">
          {!avatarFailed ? (
            <img
              src={MIRA_AVATAR_URL}
              alt="Mira virtual guide"
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#0F766E] font-display font-semibold">
              M
            </div>
          )}
        </div>
        <div className="text-left leading-tight">
          <p className="text-[12px] font-semibold text-[#0B1921] whitespace-nowrap">Ask Mira</p>
          <p className="text-[11px] text-[#0F766E] whitespace-nowrap">Voice Guide</p>
        </div>
      </button>
    );
  }

  return (
    <div
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 sm:w-[440px] max-w-[calc(100vw-2rem)] guide-enter"
      role="dialog"
      aria-label="Mira interactive voice guide"
    >
      <div className="bg-white border border-[#CBD5E1] rounded-2xl shadow-[0_28px_70px_-22px_rgba(11,25,33,0.38)] overflow-hidden">
        {/* Top bar */}
        <div className="px-4 py-3 bg-[#0B1F1D] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-[#5EEAD4] shrink-0" />
            <span className="text-[12px] font-semibold tracking-wide truncate">
              Mira · Voice Student Guide
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={voiceState === 'playing' ? 'Mute Mira voice' : 'Play Mira voice'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                voiceState === 'playing'
                  ? 'bg-[#14B8A6] text-[#042F2E]'
                  : 'bg-white/12 hover:bg-white/22 text-white'
              }`}
            >
              {voiceState === 'loading' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Loading
                </>
              ) : voiceState === 'playing' ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  Stop
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  Listen
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close guide"
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Character + speech content */}
        <div className="p-5 space-y-4">
          <div className="flex gap-4 items-start">
            <div className="guide-float shrink-0 flex flex-col items-center">
              <div className="relative w-[92px] h-[92px] rounded-2xl overflow-hidden bg-[#F1F6F5] border border-[#DCE6E4] shadow-sm guide-wave">
                {!avatarFailed ? (
                  <img
                    src={MIRA_AVATAR_URL}
                    alt="Mira, a friendly young student girl waving and holding a notebook"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-display text-[32px] font-semibold text-[#0F766E]">
                    M
                  </div>
                )}
              </div>

              {/* Animated voice equalizer bars when Mira is speaking */}
              <div className="mt-2 h-4 flex items-center gap-0.5" aria-hidden="true">
                {voiceState === 'playing' ? (
                  [0, 1, 2, 3, 4].map((bar) => (
                    <span
                      key={bar}
                      className="w-1 bg-[#0F766E] rounded-full animate-pulse"
                      style={{
                        height: `${8 + ((bar * 5) % 9)}px`,
                        animationDelay: `${bar * 120}ms`,
                      }}
                    />
                  ))
                ) : (
                  <span className="text-[11px] font-semibold text-[#0F766E]">Mira</span>
                )}
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <h3 className="font-display text-[19px] leading-[1.22] font-semibold text-[#0B1921]">
                {quickReply
                  ? 'Mira replies:'
                  : stepIdx === 0
                    ? `Hi ${firstName}! I’m Mira`
                    : currentStep.title}
              </h3>

              {quickReply ? (
                <div className="space-y-2">
                  <p className="text-[13px] text-[#334155] leading-[1.58] bg-[#F4F8F7] border border-[#E2ECEA] rounded-xl p-3">
                    {quickReply}
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuickReply(null)}
                    className="text-[12px] font-semibold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    Back to guided tour
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-[13px] text-[#334155] leading-[1.58]">
                    {currentStep.message}
                  </p>
                  <p className="text-[12.5px] text-[#475569] leading-[1.55] bg-[#F4F8F7] border border-[#E2ECEA] rounded-xl p-3">
                    {currentStep.instruction}
                  </p>
                </>
              )}

              {voiceHint && (
                <p className="text-[11px] text-[#64748B]">{voiceHint}</p>
              )}

              {!quickReply && currentStep.targetTab && currentStep.actionLabel && (
                <button
                  type="button"
                  onClick={() => onNavigateTab(currentStep.targetTab!)}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0F766E] hover:text-[#0D5E58] pt-0.5 cursor-pointer"
                >
                  {currentStep.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive quick question box for students */}
          <form onSubmit={handleQuickAsk} className="flex items-center gap-2 pt-3 border-t border-[#EFF3F4]">
            <input
              type="text"
              value={quickAsk}
              onChange={(e) => setQuickAsk(e.target.value)}
              placeholder="Ask Mira anything about SkillSwap..."
              aria-label="Ask Mira a question"
              className="flex-1 px-3 py-2 text-[12.5px] bg-[#FAFBFD] border border-[#CBD5E1] rounded-lg text-[#0B1921] placeholder:text-[#94A3B8] min-h-[38px]"
            />
            <button
              type="submit"
              disabled={quickLoading}
              aria-label="Send question to Mira"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0F766E] hover:bg-[#0D5E58] disabled:opacity-60 text-white cursor-pointer shrink-0"
            >
              {quickLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
            </button>
          </form>
        </div>

        {/* Footer step controls */}
        <div className="px-5 py-3 bg-[#FAFBFD] border-t border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-label={`Step ${stepIdx + 1} of ${GUIDE_STEPS.length}`}>
            {GUIDE_STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setQuickReply(null);
                  setStepIdx(i);
                }}
                aria-label={`Go to step ${i + 1}: ${s.title}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === stepIdx ? 'w-5 bg-[#0F766E]' : 'w-1.5 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => {
                setQuickReply(null);
                setStepIdx((prev) => Math.max(0, prev - 1));
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium text-[#475569] hover:text-[#0B1921] disabled:opacity-40 rounded-md cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>

            {stepIdx < GUIDE_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  setQuickReply(null);
                  setStepIdx((prev) => Math.min(GUIDE_STEPS.length - 1, prev + 1));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-semibold text-white bg-[#0F766E] hover:bg-[#0D5E58] rounded-md transition-colors cursor-pointer"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="px-3.5 py-1.5 text-[12px] font-semibold text-white bg-[#0B1921] hover:bg-[#1E293B] rounded-md transition-colors cursor-pointer"
              >
                Start Exploring
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
