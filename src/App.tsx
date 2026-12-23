import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  ArrowRight,
  BarChart3,
  Flame,
  Loader2,
  LogOut,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { auth } from './lib/firebase';
import { HERO_IMAGE_URL, INITIAL_COURSES, INITIAL_STATE, SKILL_CATEGORIES } from './data/seedData';
import {
  AiInsightRecord,
  EnrolledCourse,
  NavTab,
  PeerCourse,
  SkillCategory,
  StreakDay,
  StudySession,
  SwapRequest,
  UserSkillProfile,
  WalletTransaction,
} from './types/skillswap';
import {
  deleteAiInsight,
  deleteStudySession,
  deleteUserCourse,
  ensureUserProfile,
  loadSharedCourses,
  publishCourseToCloud,
  recordEnrollmentWithCredits,
  recordStudySession,
  recordSwapProposal,
  saveAiInsight,
  saveUserBookmarks,
  saveUserSkills,
  syncWalletAndStreak,
  updateModuleCompletion,
  updateUserProfileInfo,
} from './services/skillswapService';
import { AuthHistoryEntry, readAuthHistory, recordAuthEvent } from './utils/authHistory';
import { computeActiveStreak, computePeerMatch, formatMinutes } from './utils/matching';
import { LoginPage } from './components/LoginPage';
import { TopBar } from './components/TopBar';
import { CourseCard } from './components/CourseCard';
import { CourseDetailModal } from './components/CourseDetailModal';
import { OfferSkillModal } from './components/OfferSkillModal';
import { PeerMatchesView } from './components/PeerMatchesView';
import { AiStudioView } from './components/AiStudioView';
import { AnalyticsSubTab, StudentAnalyticsView } from './components/StudentAnalyticsView';
import { ProfileSubTab, ProfileView } from './components/ProfileView';
import { AboutView } from './components/AboutView';
import { VirtualGuide } from './components/VirtualGuide';

type SortOption = 'match' | 'credits-asc' | 'rating';

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  const [profile, setProfile] = useState<UserSkillProfile>(INITIAL_STATE.profile);
  const [courses, setCourses] = useState<PeerCourse[]>(INITIAL_COURSES);
  const [savedCourseIds, setSavedCourseIds] = useState<string[]>([]);
  const [enrollments, setEnrollments] = useState<EnrolledCourse[]>([]);
  const [swapRequests, setSwapRequests] = useState<SwapRequest[]>([]);
  const [walletBalance, setWalletBalance] = useState<number>(120);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [xp, setXp] = useState<number>(125);
  const [streakDays, setStreakDays] = useState<StreakDay[]>(INITIAL_STATE.streakDays);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [currentDayIndex, setCurrentDayIndex] = useState(3);
  const [aiInsights, setAiInsights] = useState<AiInsightRecord[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);

  // Live on-site study timer
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const [timerSkill, setTimerSkill] = useState<SkillCategory>('Python');

  // Virtual student guide ("Mira") opens cleanly when user enters the site
  const [guideOpen, setGuideOpen] = useState(true);

  const [activeTab, setActiveTab] = useState<NavTab>('discover');
  const [analyticsSubTab, setAnalyticsSubTab] = useState<AnalyticsSubTab>('overview');
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('info');
  const [authHistory, setAuthHistory] = useState<AuthHistoryEntry[]>(() => readAuthHistory());
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('match');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const discoveryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        const updated = recordAuthEvent({
          action: 'Signed in',
          email: user.email || 'Unknown email',
          name: user.displayName || user.email?.split('@')[0] || 'Student',
          sessionKey: user.metadata.lastSignInTime || user.uid,
        });
        setAuthHistory(updated);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !authUser) return;
    let cancelled = false;
    setLoadingWorkspace(true);

    (async () => {
      try {
        const [workspace, sharedCourses] = await Promise.all([
          ensureUserProfile(authUser),
          loadSharedCourses(),
        ]);
        if (cancelled) return;
        setProfile(workspace.profile);
        setWalletBalance(workspace.walletBalance);
        setXp(workspace.xp);
        setStreakDays(workspace.streakDays);
        setCurrentDayIndex(workspace.currentDayIndex);
        setCheckedInToday(workspace.checkedInToday);
        setSavedCourseIds(workspace.savedCourseIds);
        setEnrollments(workspace.enrollments);
        setTransactions(workspace.transactions);
        setSwapRequests(workspace.swapRequests);
        setAiInsights(workspace.aiInsights);
        setStudySessions(workspace.studySessions);
        setCourses(sharedCourses);
        if (workspace.profile.learningGoals[0]) {
          setTimerSkill(workspace.profile.learningGoals[0]);
        }
      } catch (err) {
        console.error('Failed loading workspace:', err);
        if (!cancelled) {
          setToastMessage('Could not sync cloud data right now. Please refresh to retry.');
        }
      } finally {
        if (!cancelled) setLoadingWorkspace(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, authUser]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Automatic active website study timer (pauses cleanly when tab is hidden)
  useEffect(() => {
    if (!authUser || !timerRunning) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setActiveSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [authUser, timerRunning]);

  const showToast = (msg: string) => setToastMessage(msg);
  const getTodayIso = () => new Date().toISOString().slice(0, 10);

  const weeklyStudyMinutes = useMemo(
    () =>
      studySessions.reduce((sum, s) => sum + s.durationMinutes, 0) + Math.floor(activeSeconds / 60),
    [studySessions, activeSeconds]
  );

  const streakCount = computeActiveStreak(streakDays, currentDayIndex);

  const coursesWithMatches = useMemo(
    () =>
      courses.map((course) => ({
        course,
        match: computePeerMatch(course, profile),
      })),
    [courses, profile]
  );

  const mutualMatchCount = useMemo(
    () =>
      coursesWithMatches.filter(
        (item) => item.course.ownerId !== authUser?.uid && !item.course.isUserCreated && item.match.score >= 90
      ).length,
    [coursesWithMatches, authUser]
  );

  const filteredCatalog = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = coursesWithMatches.filter(({ course }) => {
      const catMatch = selectedCategory === 'All' || course.category === selectedCategory;
      if (!catMatch) return false;
      if (!query) return true;
      return (
        course.title.toLowerCase().includes(query) ||
        course.category.toLowerCase().includes(query) ||
        course.peerName.toLowerCase().includes(query) ||
        course.seekingSkill.toLowerCase().includes(query) ||
        course.description.toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'credits-asc') return a.course.credits - b.course.credits;
      if (sortBy === 'rating') return b.course.rating - a.course.rating;
      return b.match.score - a.match.score;
    });
  }, [coursesWithMatches, selectedCategory, searchQuery, sortBy]);

  const selectedCourseBundle = useMemo(() => {
    if (!selectedCourseId) return null;
    return coursesWithMatches.find((item) => item.course.id === selectedCourseId) ?? null;
  }, [coursesWithMatches, selectedCourseId]);

  const enrolledTitles = useMemo(
    () =>
      enrollments
        .map((e) => courses.find((c) => c.id === e.courseId)?.title || e.courseTitle || '')
        .filter(Boolean),
    [enrollments, courses]
  );

  const handleSignOut = async () => {
    try {
      if (authUser) {
        const updated = recordAuthEvent({
          action: 'Signed out',
          email: profile.email || authUser.email || 'Unknown email',
          name: profile.name || authUser.displayName || 'Student',
        });
        setAuthHistory(updated);
      }
      await signOut(auth);
      setActiveTab('discover');
    } catch {
      showToast('Unable to sign out right now.');
    }
  };

  const handleSaveProfileInfo = async (displayName: string, program: string) => {
    if (!authUser) return;
    await updateUserProfileInfo(authUser.uid, displayName, program);
    setProfile((prev) => ({ ...prev, name: displayName, program }));
    showToast('Profile information updated.');
  };

  const handleToggleSave = (courseId: string) => {
    if (!authUser) return;
    const exists = savedCourseIds.includes(courseId);
    const next = exists
      ? savedCourseIds.filter((id) => id !== courseId)
      : [...savedCourseIds, courseId];
    setSavedCourseIds(next);
    void saveUserBookmarks(authUser.uid, next).catch(() =>
      showToast('Could not update saved list in cloud.')
    );
  };

  const handleEnrollWithCredits = (course: PeerCourse) => {
    if (!authUser) return;
    if (enrollments.some((e) => e.courseId === course.id) || walletBalance < course.credits) return;

    const nextBalance = walletBalance - course.credits;
    const nextXp = xp + 20;
    const txId = `tx-${Date.now()}`;
    const todayIso = getTodayIso();
    const tx: WalletTransaction = {
      id: txId,
      date: todayIso,
      label: `Enrolled: ${course.title}`,
      category: 'Spent',
      amount: -course.credits,
      balanceAfter: nextBalance,
    };

    setWalletBalance(nextBalance);
    setXp(nextXp);
    setTransactions((prev) => [tx, ...prev]);
    setEnrollments((prev) => [
      {
        courseId: course.id,
        courseTitle: course.title,
        enrolledAt: todayIso,
        completedModuleIds: [],
        mode: 'credits',
      },
      ...prev,
    ]);

    void recordEnrollmentWithCredits({
      uid: authUser.uid,
      course,
      nextBalance,
      nextXp,
      txLabel: tx.label,
      txId,
    })
      .then(() => showToast(`Enrolled in ${course.title} (+20 pts)`))
      .catch(() => showToast('Enrollment sync failed. Please refresh.'));
  };

  const handleSubmitSwapRequest = (
    course: PeerCourse,
    offeredSkill: SkillCategory,
    message: string
  ) => {
    if (!authUser) return;
    const requestId = `swp-${Date.now()}`;
    const todayIso = getTodayIso();
    const alreadyEnrolled = enrollments.some((e) => e.courseId === course.id);
    const nextXp = xp + 15;

    setXp(nextXp);
    setSwapRequests((prev) => [
      {
        id: requestId,
        courseId: course.id,
        peerName: course.peerName,
        courseTitle: course.title,
        offeredSkill,
        requestedSkill: course.category,
        message,
        createdAt: todayIso,
        status: 'Pending',
      },
      ...prev,
    ]);
    if (!alreadyEnrolled) {
      setEnrollments((prev) => [
        {
          courseId: course.id,
          courseTitle: course.title,
          enrolledAt: todayIso,
          completedModuleIds: [],
          mode: 'swap',
        },
        ...prev,
      ]);
    }

    void recordSwapProposal({
      uid: authUser.uid,
      requestId,
      course,
      offeredSkill,
      message,
      nextXp,
      alreadyEnrolled,
    })
      .then(() => showToast(`Swap proposal saved for ${course.peerName}`))
      .catch(() => showToast('Could not save swap proposal.'));
  };

  const handleToggleModuleComplete = (courseId: string, moduleId: string) => {
    if (!authUser) return;
    const target = enrollments.find((e) => e.courseId === courseId);
    if (!target) return;
    const done = target.completedModuleIds.includes(moduleId);
    const nextCompleted = done
      ? target.completedModuleIds.filter((id) => id !== moduleId)
      : [...target.completedModuleIds, moduleId];
    const nextXp = Math.max(0, xp + (done ? -30 : 30));

    setXp(nextXp);
    setEnrollments((prev) =>
      prev.map((enr) =>
        enr.courseId === courseId ? { ...enr, completedModuleIds: nextCompleted } : enr
      )
    );

    void updateModuleCompletion(authUser.uid, courseId, nextCompleted, nextXp).catch(() =>
      showToast('Could not save module progress.')
    );
  };

  const handleCreateCourse = (newCourse: PeerCourse) => {
    if (!authUser) return;
    const nextBalance = walletBalance + 30;
    const nextXp = xp + 40;
    const todayIso = getTodayIso();
    const tx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      date: todayIso,
      label: `Published skill: ${newCourse.title}`,
      category: 'Earned',
      amount: 30,
      balanceAfter: nextBalance,
    };

    setCourses((prev) => [{ ...newCourse, ownerId: authUser.uid }, ...prev]);
    setWalletBalance(nextBalance);
    setXp(nextXp);
    setTransactions((prev) => [tx, ...prev]);
    setActiveTab('discover');
    setSelectedCategory('All');
    setSearchQuery('');

    void Promise.all([
      publishCourseToCloud(authUser.uid, newCourse),
      syncWalletAndStreak({
        uid: authUser.uid,
        walletBalance: nextBalance,
        xp: nextXp,
        streakDays,
        currentDayIndex,
        checkedInToday,
        tx,
      }),
    ])
      .then(() => showToast(`Published "${newCourse.title}" (+₹30 & +40 pts)`))
      .catch(() => showToast('Workshop saved locally, but cloud sync failed.'));
  };

  const handleToggleTeachingSkill = (skill: SkillCategory) => {
    if (!authUser) return;
    const exists = profile.teachingSkills.includes(skill);
    const next = exists
      ? profile.teachingSkills.filter((s) => s !== skill)
      : [...profile.teachingSkills, skill];
    setProfile((prev) => ({ ...prev, teachingSkills: next }));
    void saveUserSkills(authUser.uid, next, profile.learningGoals).catch(() =>
      showToast('Could not save teaching skills.')
    );
  };

  const handleToggleLearningGoal = (skill: SkillCategory) => {
    if (!authUser) return;
    const exists = profile.learningGoals.includes(skill);
    const next = exists
      ? profile.learningGoals.filter((s) => s !== skill)
      : [...profile.learningGoals, skill];
    setProfile((prev) => ({ ...prev, learningGoals: next }));
    void saveUserSkills(authUser.uid, profile.teachingSkills, next).catch(() =>
      showToast('Could not save learning goals.')
    );
  };

  const handleDailyCheckIn = () => {
    if (!authUser || checkedInToday) return;
    const nextDays = streakDays.map((day, idx) =>
      idx === currentDayIndex ? { ...day, completed: true, xpEarned: day.xpEarned + 25 } : day
    );
    const nextBalance = walletBalance + 10;
    const nextXp = xp + 25;
    const tx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      date: getTodayIso(),
      label: `Daily learning streak check-in (${streakDays[currentDayIndex].dayLabel})`,
      category: 'Bonus',
      amount: 10,
      balanceAfter: nextBalance,
    };

    setStreakDays(nextDays);
    setCheckedInToday(true);
    setXp(nextXp);
    setWalletBalance(nextBalance);
    setTransactions((prev) => [tx, ...prev]);

    void syncWalletAndStreak({
      uid: authUser.uid,
      walletBalance: nextBalance,
      xp: nextXp,
      streakDays: nextDays,
      currentDayIndex,
      checkedInToday: true,
      tx,
    })
      .then(() => showToast('Checked in! +25 pts and +₹10 saved.'))
      .catch(() => showToast('Could not save streak check-in.'));
  };

  const handleSimulateNextDay = () => {
    if (!authUser) return;
    const nextIdx = (currentDayIndex + 1) % 7;
    const nextDays =
      nextIdx === 0 ? streakDays.map((d) => ({ ...d, completed: false, xpEarned: 0 })) : streakDays;
    setStreakDays(nextDays);
    setCurrentDayIndex(nextIdx);
    setCheckedInToday(false);

    void syncWalletAndStreak({
      uid: authUser.uid,
      walletBalance,
      xp,
      streakDays: nextDays,
      currentDayIndex: nextIdx,
      checkedInToday: false,
    })
      .then(() => showToast('Clock advanced to the next day.'))
      .catch(() => showToast('Could not update demo day.'));
  };

  const handleAddDemoCredits = (amount: number) => {
    if (!authUser) return;
    const nextBalance = walletBalance + amount;
    const tx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      date: getTodayIso(),
      label: 'Simulated rupee wallet top-up',
      category: 'Bonus',
      amount,
      balanceAfter: nextBalance,
    };
    setWalletBalance(nextBalance);
    setTransactions((prev) => [tx, ...prev]);

    void syncWalletAndStreak({
      uid: authUser.uid,
      walletBalance: nextBalance,
      xp,
      streakDays,
      currentDayIndex,
      checkedInToday,
      tx,
    })
      .then(() => showToast(`Added +₹${amount} to your wallet.`))
      .catch(() => showToast('Could not save wallet top-up.'));
  };

  const handleSaveAiInsight = async (insight: Omit<AiInsightRecord, 'createdAtLabel'>) => {
    if (!authUser) return;
    const label = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    setAiInsights((prev) => [{ ...insight, createdAtLabel: label }, ...prev]);
    try {
      await saveAiInsight(authUser.uid, insight);
    } catch {
      showToast('Note generated, but could not save to cloud.');
    }
  };

  const handleDeleteAiInsight = async (insightId: string) => {
    if (!authUser) return;
    setAiInsights((prev) => prev.filter((item) => item.id !== insightId));
    try {
      await deleteAiInsight(authUser.uid, insightId);
    } catch {
      showToast('Could not delete AI note.');
    }
  };

  const handleSaveStudySession = (skill: SkillCategory, durationMinutes: number, label: string) => {
    if (!authUser) return;
    const dayLabel = (streakDays[currentDayIndex]?.dayLabel || 'Mon') as StudySession['dayLabel'];
    const session: StudySession = {
      id: `std-${Date.now()}`,
      skill,
      label: label.slice(0, 140),
      durationMinutes: Math.max(1, Math.min(600, Math.round(durationMinutes))),
      dayLabel,
      date: getTodayIso(),
    };
    const nextXp = xp + Math.min(50, Math.max(5, Math.round(session.durationMinutes / 2)));

    setStudySessions((prev) => [session, ...prev]);
    setXp(nextXp);

    void Promise.all([
      recordStudySession(authUser.uid, session),
      syncWalletAndStreak({
        uid: authUser.uid,
        walletBalance,
        xp: nextXp,
        streakDays,
        currentDayIndex,
        checkedInToday,
      }),
    ])
      .then(() => showToast(`Logged ${session.durationMinutes}m of ${skill} study!`))
      .catch(() => showToast('Could not save study session to cloud.'));
  };

  const handleSaveLiveSession = (label: string) => {
    const mins = Math.max(1, Math.floor(activeSeconds / 60));
    handleSaveStudySession(timerSkill, mins, label);
    setActiveSeconds(0);
  };

  const handleDeleteStudySession = (sessionId: string) => {
    if (!authUser) return;
    setStudySessions((prev) => prev.filter((s) => s.id !== sessionId));
    void deleteStudySession(authUser.uid, sessionId).catch(() =>
      showToast('Could not delete study session.')
    );
  };

  const handleAwardQuizReward = (params: {
    skill: SkillCategory;
    difficulty: 'Beginner' | 'Intermediate' | 'Applied';
    score: number;
    total: number;
    xpReward: number;
    creditReward: number;
  }) => {
    if (!authUser) return;
    const nextBalance = walletBalance + params.creditReward;
    const nextXp = xp + params.xpReward;
    const tx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      date: getTodayIso(),
      label: `Quiz Challenge: ${params.skill} (${params.difficulty}) · ${params.score}/${params.total}`,
      category: 'Bonus',
      amount: params.creditReward,
      balanceAfter: nextBalance,
    };

    setWalletBalance(nextBalance);
    setXp(nextXp);
    setTransactions((prev) => [tx, ...prev]);

    void syncWalletAndStreak({
      uid: authUser.uid,
      walletBalance: nextBalance,
      xp: nextXp,
      streakDays,
      currentDayIndex,
      checkedInToday,
      tx,
    })
      .then(() =>
        showToast(
          `Claimed +${params.xpReward} pts and +₹${params.creditReward} from ${params.skill} quiz!`
        )
      )
      .catch(() => showToast('Quiz reward saved locally, but cloud sync failed.'));
  };

  const handleEarnFromTeaching = (course: PeerCourse) => {
    if (!authUser) return;
    const earnedRupees = Math.max(10, Math.min(200, course.credits));
    const earnedPts = 35;
    const nextBalance = walletBalance + earnedRupees;
    const nextXp = xp + earnedPts;
    const tx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      date: getTodayIso(),
      label: `Taught session: ${course.title}`,
      category: 'Earned',
      amount: earnedRupees,
      balanceAfter: nextBalance,
    };

    setWalletBalance(nextBalance);
    setXp(nextXp);
    setTransactions((prev) => [tx, ...prev]);

    void syncWalletAndStreak({
      uid: authUser.uid,
      walletBalance: nextBalance,
      xp: nextXp,
      streakDays,
      currentDayIndex,
      checkedInToday,
      tx,
    })
      .then(() => showToast(`Earned +₹${earnedRupees} and +${earnedPts} pts for teaching!`))
      .catch(() => showToast('Teaching reward saved locally, but cloud sync failed.'));
  };

  const handleDeleteHostedCourse = (courseId: string) => {
    if (!authUser) return;
    setCourses((prev) => prev.filter((c) => c.id !== courseId));
    void deleteUserCourse(courseId)
      .then(() => showToast('Workshop removed from catalog.'))
      .catch(() => showToast('Could not remove workshop from cloud.'));
  };

  const navigateTab = (tab: NavTab, targetProfileTab: ProfileSubTab = 'info') => {
    if (tab === 'progress') {
      setAnalyticsSubTab('streaks');
      setActiveTab('analytics');
    } else if (tab === 'wallet') {
      setAnalyticsSubTab('wallet');
      setActiveTab('analytics');
    } else if (tab === 'analytics') {
      setAnalyticsSubTab('overview');
      setActiveTab('analytics');
    } else if (tab === 'arena') {
      setProfileSubTab(targetProfileTab);
      setActiveTab('arena');
    } else {
      setActiveTab(tab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetDemoView = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setActiveTab('discover');
    showToast('Discovery filters reset. Cloud account data remains safely preserved.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAFBFD] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-[#475569]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0F766E]" />
          <p className="text-[14px] font-medium">Opening SkillSwap...</p>
        </div>
      </div>
    );
  }

  if (!authUser) {
    const lastLogout = authHistory.find((entry) => entry.action === 'Signed out') || null;
    return <LoginPage lastLogout={lastLogout} />;
  }

  if (loadingWorkspace) {
    return (
      <div className="min-h-screen bg-[#FAFBFD] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-[#475569]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0F766E]" />
          <p className="text-[14px] font-medium">Syncing your peer workspace...</p>
        </div>
      </div>
    );
  }

  const rawName = (profile.name || '').trim();
  const nameSource =
    rawName && rawName.toLowerCase() !== 'student'
      ? rawName
      : (profile.email || authUser.email || '').split('@')[0] || 'Student';
  const cleanedFirstToken = nameSource.split(/[\s._-]+/)[0]?.replace(/\d+$/, '') || 'Student';
  const firstName =
    cleanedFirstToken.charAt(0).toUpperCase() + cleanedFirstToken.slice(1);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#0F172A]">
      <TopBar
        activeTab={
          activeTab === 'progress' || activeTab === 'wallet' ? 'analytics' : activeTab
        }
        userLabel={firstName}
        userFullName={profile.name}
        userEmail={profile.email || authUser.email || ''}
        userPhotoURL={profile.photoURL || authUser.photoURL || undefined}
        onSelectTab={(tab) => navigateTab(tab, 'info')}
        onOpenOfferModal={() => setShowOfferModal(true)}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1">
        {activeTab === 'discover' && (
          <div className="panel-enter">
            {/* Refined atmospheric editorial hero */}
            <section className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 pt-10 sm:pt-14 pb-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center">
                  <p className="text-[13px] font-semibold text-[#0F766E]">
                    Welcome back, {firstName}
                  </p>
                  <h1 className="mt-3 font-display text-[38px] sm:text-[48px] lg:text-[54px] leading-[1.06] font-semibold tracking-tight text-[#0F172A] text-balance">
                    Teach what you know. Learn what you need.
                  </h1>
                  <p className="mt-5 text-[16px] sm:text-[17px] leading-[1.65] text-[#475569] max-w-[54ch]">
                    Connect with classmates across Java, UI/UX, photography, Python, media editing,
                    and 3D design — with cloud-synced progress and an AI study studio tailored to
                    your goals.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }
                      className="inline-flex items-center gap-2 px-5 py-3 text-[14px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
                    >
                      Explore Peer Skills
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('ai')}
                      className="inline-flex items-center gap-2 px-5 py-3 text-[14px] font-semibold text-[#0F172A] bg-white hover:bg-[#F1F4F7] border border-[#CBD5E1] rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[44px]"
                    >
                      <Sparkles className="w-4 h-4 text-[#0F766E]" />
                      Open AI Studio
                    </button>
                  </div>
                </div>

                {/* Right visual anchor */}
                <div className="lg:col-span-6">
                  <div className="relative w-full h-full min-h-[260px] sm:min-h-[340px] lg:min-h-[390px] rounded-2xl overflow-hidden bg-[#0B1F1D] shadow-[0_20px_48px_-20px_rgba(15,23,42,0.22)]">
                    {!heroImgFailed ? (
                      <>
                        <img
                          src={HERO_IMAGE_URL}
                          alt="University students collaborating across laptops, UI sketches, and a camera in a sunlit studio"
                          referrerPolicy="no-referrer"
                          onError={() => setHeroImgFailed(true)}
                          className="w-full h-full lg:h-full object-cover"
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#091A18]/80 to-transparent"
                          aria-hidden="true"
                        />
                        <p className="absolute left-5 bottom-4 right-5 text-[13px] font-medium text-white/95">
                          Peer workshops across six campus disciplines · Cloud synced to your account
                        </p>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#0B1F1D] text-white">
                        <p className="font-display text-[26px] font-semibold">SkillSwap Studio</p>
                        <p className="mt-2 text-[14px] text-[#CBD5E1]">
                          Peer learning across code, design, photography, and 3D craft.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Full-width 4-column interactive KPI strip directly beneath hero split */}
              <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E8F0] rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => navigateTab('wallet')}
                  className="p-5 sm:p-6 text-left hover:bg-[#FAFBFD] transition-colors cursor-pointer rounded-tl-2xl lg:rounded-l-2xl"
                >
                  <p className="text-[12px] font-medium text-[#64748B]">Rupee Wallet (₹)</p>
                  <p className="mt-1.5 font-mono text-[28px] font-semibold tabular-nums text-[#0F172A]">
                    ₹{walletBalance}
                  </p>
                  <p className="mt-1 text-[12px] font-medium text-[#0F766E]">Teach &amp; earn ₹ →</p>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTab('progress')}
                  className="p-5 sm:p-6 text-left hover:bg-[#FAFBFD] transition-colors cursor-pointer border-l border-[#E2E8F0] lg:border-l-0 rounded-tr-2xl lg:rounded-none"
                >
                  <p className="text-[12px] font-medium text-[#64748B]">Active Streak</p>
                  <p className="mt-1.5 font-mono text-[28px] font-semibold tabular-nums text-[#92400E] inline-flex items-center gap-1.5">
                    <Flame className="w-5 h-5" />
                    {streakCount}{' '}
                    <span className="text-[13px] font-normal text-[#64748B]">days</span>
                  </p>
                  <p className="mt-1 text-[12px] font-medium text-[#0F766E]">
                    {checkedInToday ? 'Checked in today →' : 'Check in for +₹10 & +25 pts →'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTab('analytics')}
                  className="p-5 sm:p-6 text-left hover:bg-[#FAFBFD] transition-colors cursor-pointer lg:rounded-none rounded-bl-2xl"
                >
                  <p className="text-[12px] font-medium text-[#64748B]">Study Time (Week)</p>
                  <p className="mt-1.5 font-mono text-[28px] font-semibold tabular-nums text-[#0F172A]">
                    {formatMinutes(weeklyStudyMinutes)}
                  </p>
                  <p className="mt-1 text-[12px] text-[#0F766E] font-medium">
                    Open analytics →
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTab('matches')}
                  className="p-5 sm:p-6 text-left hover:bg-[#FAFBFD] transition-colors cursor-pointer border-l border-[#E2E8F0] lg:border-l-0 rounded-br-2xl lg:rounded-r-2xl"
                >
                  <p className="text-[12px] font-medium text-[#64748B]">Mutual Peer Matches</p>
                  <p className="mt-1.5 font-mono text-[28px] font-semibold tabular-nums text-[#0F766E]">
                    {mutualMatchCount}{' '}
                    <span className="text-[13px] font-normal text-[#64748B]">
                      available
                    </span>
                  </p>
                  <p className="mt-1 text-[12px] font-medium text-[#0F766E]">Tune your profile →</p>
                </button>
              </div>

              {/* Feature Spotlight: Interactive Quiz Arena & Student Analytics */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => navigateTab('arena', 'quizzes')}
                  className="group surface-elevated rounded-2xl p-5 sm:p-6 text-left flex items-start justify-between gap-4 hover:border-[#0F766E]/50 transition-colors cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#92400E]">
                      <Trophy className="w-3.5 h-3.5" />
                      {firstName}’s Skill Hub
                    </span>
                    <h2 className="font-display text-[20px] font-semibold text-[#0B1921] group-hover:text-[#0F766E] transition-colors">
                      Test your skills &amp; unlock badges
                    </h2>
                    <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                      Take quick 4-question AI quizzes in any discipline to earn points and bonus
                      rupees (₹).
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-[#64748B] group-hover:text-[#0F766E] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                </button>

                <button
                  type="button"
                  onClick={() => navigateTab('analytics')}
                  className="group surface-elevated rounded-2xl p-5 sm:p-6 text-left flex items-start justify-between gap-4 hover:border-[#0F766E]/50 transition-colors cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0F766E]">
                      <BarChart3 className="w-3.5 h-3.5" />
                      Student Readiness Analytics
                    </span>
                    <h2 className="font-display text-[20px] font-semibold text-[#0B1921] group-hover:text-[#0F766E] transition-colors">
                      Track study focus, velocity &amp; trends
                    </h2>
                    <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                      See your consistency score, weekly focus curve vs. target, and skill breakdown
                      donut chart.
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-[#64748B] group-hover:text-[#0F766E] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                </button>
              </div>
            </section>

            {/* Skill Discovery section */}
            <section
              ref={discoveryRef}
              className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 pt-6 pb-16 sm:pb-20"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
                <div>
                  <h2 className="font-display text-[28px] sm:text-[34px] font-semibold text-[#0F172A]">
                    Discover Student Workshops
                  </h2>
                  <p className="mt-1 text-[14px] text-[#64748B]">
                    Showing{' '}
                    <span className="font-mono tabular-nums text-[#0F172A]">
                      {filteredCatalog.length}
                    </span>{' '}
                    workshops · Match scores recalculate live from your skills
                  </p>
                </div>

                {/* Search + Sort controls */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search skill or peer..."
                      aria-label="Search skill or peer"
                      className="w-full sm:w-64 pl-9 pr-3 py-2 text-[14px] bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] min-h-[42px]"
                    />
                  </div>

                  <div className="relative flex items-center">
                    <SlidersHorizontal className="w-4 h-4 text-[#94A3B8] absolute left-3 pointer-events-none" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Sort courses"
                      className="w-full sm:w-auto pl-9 pr-8 py-2 text-[13px] font-medium bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] min-h-[42px] cursor-pointer"
                    >
                      <option value="match">Sort: Highest Match</option>
                      <option value="credits-asc">Sort: Lowest Fee (₹)</option>
                      <option value="rating">Sort: Highest Rated</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Interactive discipline filter tabs */}
              <div
                className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-2"
                role="tablist"
                aria-label="Filter by skill category"
              >
                {(['All', ...SKILL_CATEGORIES] as const).map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-2 text-[13px] font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] ${
                        isActive
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-white text-[#475569] border border-[#E2E8F0] hover:border-[#94A3B8] hover:text-[#0F172A]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Course card grid */}
              {filteredCatalog.length === 0 ? (
                <div className="mt-8 bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center">
                  <p className="font-display text-[20px] font-semibold text-[#0F172A]">
                    No matching workshops found
                  </p>
                  <p className="mt-2 text-[14px] text-[#64748B]">
                    Try clearing your search term or switching back to all skill categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                    }}
                    className="mt-5 px-4 py-2 text-[13px] font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCatalog.map(({ course, match }) => {
                    const enrollment = enrollments.find((e) => e.courseId === course.id);
                    const pct = enrollment
                      ? Math.round(
                          (enrollment.completedModuleIds.length / course.modules.length) * 100
                        )
                      : undefined;
                    return (
                      <CourseCard
                        key={course.id}
                        course={course}
                        match={match}
                        isSaved={savedCourseIds.includes(course.id)}
                        isEnrolled={Boolean(enrollment)}
                        progressPercent={pct}
                        onSelect={(c) => setSelectedCourseId(c.id)}
                        onToggleSave={handleToggleSave}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'matches' && (
          <PeerMatchesView
            profile={profile}
            courses={courses}
            swapRequests={swapRequests}
            onToggleTeachingSkill={handleToggleTeachingSkill}
            onToggleLearningGoal={handleToggleLearningGoal}
            onSelectCourse={(c) => setSelectedCourseId(c.id)}
          />
        )}

        {activeTab === 'ai' && (
          <AiStudioView
            profile={profile}
            courses={courses}
            enrolledTitles={enrolledTitles}
            savedInsights={aiInsights}
            onSaveInsight={handleSaveAiInsight}
            onDeleteInsight={handleDeleteAiInsight}
            onSelectCourse={(c) => setSelectedCourseId(c.id)}
          />
        )}

        {(activeTab === 'analytics' || activeTab === 'progress' || activeTab === 'wallet') && (
          <StudentAnalyticsView
            subTab={analyticsSubTab}
            onChangeSubTab={setAnalyticsSubTab}
            xp={xp}
            streakDays={streakDays}
            currentDayIndex={currentDayIndex}
            checkedInToday={checkedInToday}
            learningGoals={profile.learningGoals}
            courses={courses}
            enrollments={enrollments}
            savedCourseIds={savedCourseIds}
            mutualMatchCount={mutualMatchCount}
            walletBalance={walletBalance}
            transactions={transactions}
            studySessions={studySessions}
            activeSeconds={activeSeconds}
            timerRunning={timerRunning}
            timerSkill={timerSkill}
            onToggleTimer={() => setTimerRunning((prev) => !prev)}
            onResetTimer={() => setActiveSeconds(0)}
            onChangeTimerSkill={setTimerSkill}
            onSaveLiveSession={handleSaveLiveSession}
            onLogQuickSession={handleSaveStudySession}
            onDeleteSession={handleDeleteStudySession}
            onDailyCheckIn={handleDailyCheckIn}
            onSimulateNextDay={handleSimulateNextDay}
            onToggleModuleComplete={handleToggleModuleComplete}
            onSelectCourse={(c) => setSelectedCourseId(c.id)}
            onToggleSave={handleToggleSave}
            onBrowseCatalog={() => navigateTab('discover')}
            onAddDemoCredits={handleAddDemoCredits}
            onOpenArena={() => navigateTab('arena', 'quizzes')}
            currentUserId={authUser.uid}
            onEarnFromTeaching={handleEarnFromTeaching}
            onDeleteHostedCourse={handleDeleteHostedCourse}
            onOpenOfferModal={() => setShowOfferModal(true)}
          />
        )}

        {activeTab === 'arena' && (
          <ProfileView
            subTab={profileSubTab}
            onChangeSubTab={setProfileSubTab}
            authUser={authUser}
            profile={profile}
            firstName={firstName}
            xp={xp}
            walletBalance={walletBalance}
            streakCount={streakCount}
            enrollments={enrollments}
            swapRequests={swapRequests}
            studySessions={studySessions}
            activeSeconds={activeSeconds}
            transactions={transactions}
            courses={courses}
            authHistory={authHistory}
            onSaveProfileInfo={handleSaveProfileInfo}
            onToggleTeachingSkill={handleToggleTeachingSkill}
            onToggleLearningGoal={handleToggleLearningGoal}
            onSignOut={() => void handleSignOut()}
            onSelectCourse={(c) => setSelectedCourseId(c.id)}
            onAwardQuizReward={handleAwardQuizReward}
            onOpenAnalytics={() => navigateTab('analytics')}
            onOpenOfferModal={() => setShowOfferModal(true)}
          />
        )}

        {activeTab === 'about' && (
          <AboutView
            onResetDemoData={handleResetDemoView}
            onExplore={() => setActiveTab('discover')}
          />
        )}
      </main>

      {/* Clean account-aware footer */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-8 flex flex-col md:flex-row md:items-center justify-between gap-5 text-[13px] text-[#64748B]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="font-display font-semibold text-[#0F172A]">SkillSwap</span>
            <span className="text-[#CBD5E1]">·</span>
            <span>Signed in as {profile.name}</span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 text-[#0F766E] hover:text-[#115E59] font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            {(['discover', 'matches', 'analytics', 'arena', 'ai', 'about'] as NavTab[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => navigateTab(tab)}
                  className="hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  {tab === 'matches'
                    ? 'Peer Matches'
                    : tab === 'ai'
                      ? 'AI Studio'
                      : tab === 'arena'
                        ? firstName
                        : tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              )
            )}
          </div>
        </div>
      </footer>

      {/* Detail modal */}
      {selectedCourseBundle && (
        <CourseDetailModal
          course={selectedCourseBundle.course}
          match={selectedCourseBundle.match}
          profile={profile}
          walletBalance={walletBalance}
          isSaved={savedCourseIds.includes(selectedCourseBundle.course.id)}
          enrollment={enrollments.find((e) => e.courseId === selectedCourseBundle.course.id)}
          onClose={() => setSelectedCourseId(null)}
          onToggleSave={handleToggleSave}
          onEnrollWithCredits={handleEnrollWithCredits}
          onSubmitSwapRequest={handleSubmitSwapRequest}
          onToggleModuleComplete={handleToggleModuleComplete}
        />
      )}

      {/* Offer a skill modal */}
      {showOfferModal && (
        <OfferSkillModal
          defaultPeerName={profile.name}
          onClose={() => setShowOfferModal(false)}
          onCreateCourse={handleCreateCourse}
        />
      )}

      {/* Interactive virtual student guide ("Mira") */}
      <VirtualGuide
        studentName={profile.name}
        isOpen={guideOpen}
        onOpen={() => setGuideOpen(true)}
        onClose={() => setGuideOpen(false)}
        onNavigateTab={(tab) => navigateTab(tab, tab === 'arena' ? 'quizzes' : 'info')}
      />

      {/* Subtle transient feedback toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-[#0F172A] text-white text-[13px] font-medium shadow-lg max-w-sm"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-[#94A3B8] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
