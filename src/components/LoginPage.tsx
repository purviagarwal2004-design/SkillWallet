import { useRef, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, BookOpen, Loader2, ShieldCheck, Sparkles, Users, Volume2, VolumeX } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { HERO_IMAGE_URL } from '../data/seedData';
import { requestMiraVoice } from '../services/aiService';
import { MIRA_AVATAR_URL } from './VirtualGuide';

import { AuthHistoryEntry, formatAuthTimestamp } from '../utils/authHistory';

interface LoginPageProps {
  onSignedIn?: () => void;
  lastLogout?: AuthHistoryEntry | null;
}

export function LoginPage({ onSignedIn, lastLogout }: LoginPageProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [miraFailed, setMiraFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const toggleIntroSpeech = async () => {
    if (voiceState === 'playing' || voiceState === 'loading') {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setVoiceState('idle');
      return;
    }

    const introText =
      'Hello! Welcome to SkillSwap. I am Mira, your study guide. Here students teach one skill they love and learn something new from classmates, like Java, Python, UI design, photography, media editing, and 3D design. Click Continue with Google to enter and I will show you around!';

    setVoiceState('loading');
    try {
      const { audioUrl } = await requestMiraVoice(introText);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.onended = () => setVoiceState('idle');
      audio.onerror = () => setVoiceState('idle');
      await audio.play();
      setVoiceState('playing');
    } catch {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(introText);
        utterance.rate = 0.96;
        utterance.pitch = 1.06;
        utterance.onend = () => setVoiceState('idle');
        utterance.onerror = () => setVoiceState('idle');
        setVoiceState('playing');
        window.speechSynthesis.speak(utterance);
      } else {
        setVoiceState('idle');
      }
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSignedIn?.();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in was canceled before completion. Please try again whenever ready.');
      } else if (code === 'auth/popup-blocked') {
        setError('Your browser blocked the sign-in popup. Please allow popups and try again.');
      } else {
        setError('Unable to sign in with Google right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#FAFBFD]">
      {/* Left atmospheric editorial studio panel */}
      <section className="relative lg:col-span-7 bg-[#0B1F1D] text-white flex flex-col justify-between overflow-hidden min-h-[380px] lg:min-h-screen">
        {!imgFailed && (
          <>
            <img
              src={HERO_IMAGE_URL}
              alt="College students collaborating in a sunlit studio"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#091A18] via-[#0B1F1D]/80 to-[#0B1F1D]/60"
              aria-hidden="true"
            />
          </>
        )}

        <div className="relative z-10 p-8 sm:p-12 lg:p-14">
          <div className="font-display text-[26px] font-semibold tracking-tight text-white">
            SkillSwap
          </div>
        </div>

        <div className="relative z-10 p-8 sm:p-12 lg:p-14 max-w-2xl space-y-8">
          <div>
            <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[54px] leading-[1.06] font-semibold tracking-tight text-white text-balance">
              Trade practical skills with classmates across campus.
            </h1>
            <p className="mt-5 text-[16px] sm:text-[17px] leading-[1.65] text-[#CBD5E1] max-w-[52ch]">
              Discover peer-led sessions across Java, UI/UX, photography, Python, media editing,
              and 3D design — now with cloud-synced progress and Gemini-powered study coaching.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-white/15 text-[13px]">
            <div>
              <Users className="w-4 h-4 text-[#5EEAD4]" />
              <p className="mt-2 font-semibold text-white">Reciprocal Matching</p>
              <p className="mt-1 text-[#CBD5E1] leading-relaxed">
                Pair what you teach with what you want to learn.
              </p>
            </div>
            <div>
              <Sparkles className="w-4 h-4 text-[#5EEAD4]" />
              <p className="mt-2 font-semibold text-white">AI Study Studio</p>
              <p className="mt-1 text-[#CBD5E1] leading-relaxed">
                Draft syllabi, swap pitches, and personalized study advice.
              </p>
            </div>
            <div>
              <BookOpen className="w-4 h-4 text-[#5EEAD4]" />
              <p className="mt-2 font-semibold text-white">Synced Workspace</p>
              <p className="mt-1 text-[#CBD5E1] leading-relaxed">
                Save streaks, credits, and modules to your account.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Right clean login panel */}
      <section className="lg:col-span-5 flex flex-col justify-center items-center px-6 py-12 sm:px-12 lg:px-14 bg-[#FAFBFD]">
        <div className="w-full max-w-[400px]">
          <p className="text-[12px] font-semibold tracking-wide text-[#0F766E]">
            Campus Member Access
          </p>
          <h2 className="mt-2 font-display text-[30px] sm:text-[34px] leading-[1.15] font-semibold text-[#0F172A]">
            Sign in to SkillSwap
          </h2>
          <p className="mt-3 text-[15px] text-[#475569] leading-[1.6]">
            Continue with your Google account to access your personalized peer catalog, streak
            tracker, credit ledger, and AI advisor.
          </p>

          <div className="mt-8 bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm space-y-5">
            {lastLogout && (
              <div className="px-3.5 py-2.5 rounded-lg bg-[#E7F6F3] border border-[#0F766E]/20 text-[12.5px] text-[#0D5E58] leading-snug">
                Signed out from <strong>{lastLogout.email}</strong> on{' '}
                {formatAuthTimestamp(lastLogout.timestamp)}.
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-60 text-white text-[14px] font-semibold transition-colors cursor-pointer min-h-[48px]"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.3-2.04 3.01l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.47 0-.72-.06-1.42-.18-2.09H12z"
                />
                <path
                  fill="#34A853"
                  d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64C4.57 19.72 8.01 22 12 22z"
                />
                <path
                  fill="#4A90E2"
                  d="M6.3 13.75a5.96 5.96 0 0 1 0-3.5V7.61H2.89a9.99 9.99 0 0 0 0 8.78l3.41-2.64z"
                />
                <path
                  fill="#FBBC05"
                  d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.02 14.74 2 12 2 8.01 2 4.57 4.28 2.89 7.61l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z"
                />
              </svg>
              <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
              {!loading && <ArrowRight className="w-4 h-4 ml-auto opacity-75" />}
            </button>

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <div className="pt-3 border-t border-[#F1F4F7] flex items-start gap-2.5 text-[12px] text-[#64748B] leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
              <span>
                Your profile, email, saved courses, and AI notes remain private to your account and
                protected by cloud security rules.
              </span>
            </div>
          </div>

          <p className="mt-6 text-[12px] text-center text-[#64748B]">
            New to SkillSwap? Signing in automatically sets up your starter peer profile and 120
            demo swap credits.
          </p>

          {/* Mira greeting card visible immediately upon entering the website */}
          <div className="mt-8 guide-enter bg-white border border-[#DCE6E4] rounded-2xl p-4 shadow-[0_12px_30px_-18px_rgba(11,25,33,0.18)] flex items-start gap-3.5">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F1F6F5] border border-[#DCE6E4] shrink-0 guide-wave">
              {!miraFailed ? (
                <img
                  src={MIRA_AVATAR_URL}
                  alt="Mira virtual student guide waving hello"
                  referrerPolicy="no-referrer"
                  onError={() => setMiraFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-display text-[22px] font-semibold text-[#0F766E]">
                  M
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-semibold text-[#0F766E]">Hi! I’m Mira, your guide</p>
                <button
                  type="button"
                  onClick={() => void toggleIntroSpeech()}
                  aria-label={voiceState === 'playing' ? 'Stop Mira greeting' : 'Hear Mira introduce SkillSwap'}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold text-[#0F766E] bg-[#E7F6F3] hover:bg-[#D1FAE5] cursor-pointer"
                >
                  {voiceState === 'loading' ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : voiceState === 'playing' ? (
                    <VolumeX className="w-3 h-3" />
                  ) : (
                    <Volume2 className="w-3 h-3" />
                  )}
                  {voiceState === 'loading' ? 'Loading' : voiceState === 'playing' ? 'Stop' : 'Listen'}
                </button>
              </div>
              <p className="mt-1 text-[12.5px] text-[#475569] leading-relaxed">
                Sign in with Google above and I’ll walk you through discovering workshops, matching
                with classmates, tracking study time, and using the AI coach.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
