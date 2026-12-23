import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { INITIAL_COURSES } from '../data/seedData';
import {
  AiInsightRecord,
  EnrolledCourse,
  PeerCourse,
  SkillCategory,
  StreakDay,
  StudySession,
  SwapRequest,
  UserSkillProfile,
  WalletTransaction,
} from '../types/skillswap';

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function safeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `id_${Date.now()}`;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface LoadedUserWorkspace {
  profile: UserSkillProfile;
  walletBalance: number;
  xp: number;
  streakDays: StreakDay[];
  currentDayIndex: number;
  checkedInToday: boolean;
  savedCourseIds: string[];
  enrollments: EnrolledCourse[];
  transactions: WalletTransaction[];
  swapRequests: SwapRequest[];
  aiInsights: AiInsightRecord[];
  studySessions: StudySession[];
}

function buildStreakDays(completedDays: string[], xpMap?: Record<string, number>): StreakDay[] {
  const completedSet = new Set(completedDays);
  return WEEK_DAYS.map((dayLabel) => ({
    dayLabel,
    completed: completedSet.has(dayLabel),
    xpEarned: completedSet.has(dayLabel) ? Number(xpMap?.[dayLabel] ?? 25) : 0,
  }));
}

export async function ensureUserProfile(user: User): Promise<LoadedUserWorkspace> {
  const uid = safeDocId(user.uid);
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
      const emailPrefix = (user.email || '').split('@')[0] || '';
      const formattedEmailName = emailPrefix
        .split(/[._-]+/)
        .map((part) => part.replace(/\d+$/, ''))
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
      const displayName = (user.displayName || formattedEmailName || 'Student').slice(0, 100);
      const email = (user.email || 'student@campus.edu').slice(0, 180);
      const photoURL = (user.photoURL || '').slice(0, 500);
      const todayIso = getTodayIso();
      const initialBalance = 120;
      const initialCompleted = ['Mon', 'Tue', 'Wed'];
      const initialXpMap: Record<string, number> = { Mon: 40, Tue: 50, Wed: 35 };

      const batch = writeBatch(db);
      batch.set(userRef, {
        uid,
        displayName,
        email,
        ...(photoURL ? { photoURL } : {}),
        program: 'College Peer Community',
        teachingSkills: ['Java', 'UI/UX'],
        learningGoals: ['Python', 'Photography', '3D Design'],
        walletBalance: initialBalance,
        xp: 125,
        streakCompletedDays: initialCompleted,
        streakXpMap: initialXpMap,
        currentDayIndex: 3,
        checkedInToday: false,
        savedCourseIds: ['crs-photo-light'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const starterTxRef = doc(db, 'users', uid, 'transactions', `tx-starter-${Date.now()}`);
      batch.set(starterTxRef, {
        ownerId: uid,
        label: 'Welcome starter balance',
        category: 'Bonus',
        amount: initialBalance,
        balanceAfter: initialBalance,
        date: todayIso,
        createdAt: serverTimestamp(),
      });

      await batch.commit();

      return {
        profile: {
          name: displayName,
          email,
          photoURL: photoURL || undefined,
          program: 'College Peer Community',
          teachingSkills: ['Java', 'UI/UX'],
          learningGoals: ['Python', 'Photography', '3D Design'],
        },
        walletBalance: initialBalance,
        xp: 125,
        streakDays: buildStreakDays(initialCompleted, initialXpMap),
        currentDayIndex: 3,
        checkedInToday: false,
        savedCourseIds: ['crs-photo-light'],
        enrollments: [],
        transactions: [
          {
            id: starterTxRef.id,
            date: todayIso,
            label: 'Welcome starter balance',
            category: 'Bonus',
            amount: initialBalance,
            balanceAfter: initialBalance,
          },
        ],
        swapRequests: [],
        aiInsights: [],
        studySessions: [],
      };
    }

    const data = snap.data();

    const [enrSnap, txSnap, swapSnap, aiSnap, studySnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'enrollments'), limit(50))),
      getDocs(
        query(
          collection(db, 'users', uid, 'transactions'),
          orderBy('createdAt', 'desc'),
          limit(60)
        )
      ),
      getDocs(
        query(
          collection(db, 'users', uid, 'swapRequests'),
          orderBy('createdAt', 'desc'),
          limit(40)
        )
      ),
      getDocs(
        query(
          collection(db, 'users', uid, 'aiInsights'),
          orderBy('createdAt', 'desc'),
          limit(25)
        )
      ),
      getDocs(
        query(
          collection(db, 'users', uid, 'studySessions'),
          orderBy('createdAt', 'desc'),
          limit(60)
        )
      ),
    ]);

    const enrollments: EnrolledCourse[] = enrSnap.docs.map((d) => {
      const val = d.data();
      return {
        courseId: String(val.courseId || d.id),
        courseTitle: String(val.courseTitle || ''),
        mode: val.mode === 'swap' ? 'swap' : 'credits',
        completedModuleIds: Array.isArray(val.completedModuleIds) ? val.completedModuleIds : [],
        enrolledAt: String(val.enrolledAt || getTodayIso()),
      };
    });

    const transactions: WalletTransaction[] = txSnap.docs.map((d) => {
      const val = d.data();
      return {
        id: d.id,
        date: String(val.date || getTodayIso()),
        label: String(val.label || 'Wallet activity'),
        category:
          val.category === 'Earned' || val.category === 'Spent' || val.category === 'Bonus'
            ? val.category
            : 'Bonus',
        amount: Number(val.amount || 0),
        balanceAfter: Number(val.balanceAfter || 0),
      };
    });

    const swapRequests: SwapRequest[] = swapSnap.docs.map((d) => {
      const val = d.data();
      return {
        id: d.id,
        courseId: String(val.courseId || ''),
        peerName: String(val.peerName || ''),
        courseTitle: String(val.courseTitle || ''),
        offeredSkill: val.offeredSkill as SkillCategory,
        requestedSkill: val.requestedSkill as SkillCategory,
        message: String(val.message || ''),
        createdAt: String(val.createdAtDate || getTodayIso()),
        status: val.status === 'Accepted' ? 'Accepted' : 'Pending',
      };
    });

    const aiInsights: AiInsightRecord[] = aiSnap.docs.map((d) => {
      const val = d.data();
      const ts = val.createdAt?.toDate ? val.createdAt.toDate() : new Date();
      return {
        id: d.id,
        kind: val.kind === 'match' ? 'match' : 'coach',
        title: String(val.title || 'AI Note'),
        prompt: String(val.prompt || ''),
        content: String(val.content || ''),
        createdAtLabel: ts.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      };
    });

    const studySessions: StudySession[] = studySnap.docs.map((d) => {
      const val = d.data();
      return {
        id: d.id,
        skill: val.skill as SkillCategory,
        label: String(val.label || 'Study session'),
        durationMinutes: Number(val.durationMinutes || 15),
        dayLabel: (WEEK_DAYS.includes(String(val.dayLabel))
          ? String(val.dayLabel)
          : 'Mon') as StudySession['dayLabel'],
        date: String(val.date || getTodayIso()),
      };
    });

    return {
      profile: {
        name: String(data.displayName || user.displayName || 'Student'),
        email: String(data.email || user.email || ''),
        photoURL: data.photoURL ? String(data.photoURL) : user.photoURL || undefined,
        program: String(data.program || 'College Peer Community'),
        teachingSkills: Array.isArray(data.teachingSkills) ? data.teachingSkills.slice(0, 6) : [],
        learningGoals: Array.isArray(data.learningGoals) ? data.learningGoals.slice(0, 6) : [],
      },
      walletBalance: Number(data.walletBalance ?? 0),
      xp: Number(data.xp ?? 0),
      streakDays: buildStreakDays(
        Array.isArray(data.streakCompletedDays) ? data.streakCompletedDays : [],
        data.streakXpMap as Record<string, number> | undefined
      ),
      currentDayIndex: Number(data.currentDayIndex ?? 0),
      checkedInToday: Boolean(data.checkedInToday),
      savedCourseIds: Array.isArray(data.savedCourseIds) ? data.savedCourseIds.slice(0, 50) : [],
      enrollments,
      transactions,
      swapRequests,
      aiInsights,
      studySessions,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function loadSharedCourses(): Promise<PeerCourse[]> {
  try {
    const snap = await getDocs(query(collection(db, 'courses'), limit(50)));
    const dbCourses: PeerCourse[] = snap.docs.map((d) => {
      const val = d.data();
      return {
        id: d.id,
        ownerId: String(val.ownerId || ''),
        title: String(val.title || ''),
        category: val.category as SkillCategory,
        seekingSkill: val.seekingSkill as SkillCategory,
        peerName: String(val.peerName || ''),
        peerDepartment: String(val.peerDepartment || 'Student Host'),
        peerYear: String(val.peerYear || ''),
        level: val.level,
        format: val.format,
        sessionCount: Number(val.sessionCount || 3),
        totalMinutes: Number(val.totalMinutes || 135),
        credits: Number(val.credits || 25),
        rating: Number(val.rating || 5),
        description: String(val.description || ''),
        outcome: String(val.outcome || ''),
        imageUrl: val.imageUrl ? String(val.imageUrl) : undefined,
        plateVariant: val.plateVariant || undefined,
        modules: Array.isArray(val.modules) ? val.modules : [],
        isSeed: Boolean(val.isSeed),
      };
    });

    // Merge curated starter catalog with user-published Firestore workshops (no duplicates)
    const dbIds = new Set(dbCourses.map((c) => c.id));
    const curated = INITIAL_COURSES.filter((c) => !dbIds.has(c.id));
    return [...dbCourses, ...curated];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'courses');
  }
}

export async function publishCourseToCloud(uid: string, course: PeerCourse): Promise<PeerCourse> {
  const safeUid = safeDocId(uid);
  const courseId = safeDocId(course.id);
  const ref = doc(db, 'courses', courseId);

  try {
    await setDoc(ref, {
      ownerId: safeUid,
      title: course.title.slice(0, 120),
      category: course.category,
      seekingSkill: course.seekingSkill,
      peerName: course.peerName.slice(0, 100),
      peerDepartment: course.peerDepartment.slice(0, 100),
      peerYear: course.peerYear.slice(0, 40),
      level: course.level,
      format: course.format,
      sessionCount: course.sessionCount,
      totalMinutes: course.totalMinutes,
      credits: course.credits,
      rating: course.rating,
      description: course.description.slice(0, 1000),
      outcome: course.outcome.slice(0, 320),
      ...(course.imageUrl ? { imageUrl: course.imageUrl.slice(0, 300) } : {}),
      ...(course.plateVariant ? { plateVariant: course.plateVariant } : {}),
      modules: course.modules.slice(0, 12),
      isSeed: false,
      createdAt: serverTimestamp(),
    });
    return { ...course, id: courseId, ownerId: safeUid };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `courses/${courseId}`);
  }
}

export async function deleteUserCourse(courseId: string): Promise<void> {
  const safeId = safeDocId(courseId);
  try {
    await deleteDoc(doc(db, 'courses', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `courses/${safeId}`);
  }
}

export async function saveUserSkills(
  uid: string,
  teachingSkills: SkillCategory[],
  learningGoals: SkillCategory[]
): Promise<void> {
  const safeUid = safeDocId(uid);
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      teachingSkills: teachingSkills.slice(0, 6),
      learningGoals: learningGoals.slice(0, 6),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export async function updateUserProfileInfo(
  uid: string,
  displayName: string,
  program: string
): Promise<void> {
  const safeUid = safeDocId(uid);
  const safeName = displayName.trim().slice(0, 100);
  const safeProgram = program.trim().slice(0, 120) || 'College Peer Community';
  if (!safeName) {
    throw new Error('Display name cannot be empty.');
  }
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      displayName: safeName,
      program: safeProgram,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export async function saveUserBookmarks(uid: string, savedCourseIds: string[]): Promise<void> {
  const safeUid = safeDocId(uid);
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      savedCourseIds: savedCourseIds.slice(0, 50),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export async function recordEnrollmentWithCredits(params: {
  uid: string;
  course: PeerCourse;
  nextBalance: number;
  nextXp: number;
  txLabel: string;
  txId: string;
}): Promise<void> {
  const safeUid = safeDocId(params.uid);
  const courseId = safeDocId(params.course.id);
  const txId = safeDocId(params.txId);
  const todayIso = getTodayIso();

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', safeUid), {
      walletBalance: Math.max(0, Math.min(100000, params.nextBalance)),
      xp: Math.max(0, Math.min(1000000, params.nextXp)),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', safeUid, 'enrollments', courseId), {
      ownerId: safeUid,
      courseId,
      courseTitle: params.course.title.slice(0, 140),
      mode: 'credits',
      completedModuleIds: [],
      enrolledAt: todayIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', safeUid, 'transactions', txId), {
      ownerId: safeUid,
      label: params.txLabel.slice(0, 180),
      category: 'Spent',
      amount: -Math.abs(params.course.credits),
      balanceAfter: Math.max(0, params.nextBalance),
      date: todayIso,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}/enrollments/${courseId}`);
  }
}

export async function recordSwapProposal(params: {
  uid: string;
  requestId: string;
  course: PeerCourse;
  offeredSkill: SkillCategory;
  message: string;
  nextXp: number;
  alreadyEnrolled: boolean;
}): Promise<void> {
  const safeUid = safeDocId(params.uid);
  const courseId = safeDocId(params.course.id);
  const requestId = safeDocId(params.requestId);
  const todayIso = getTodayIso();

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', safeUid), {
      xp: Math.max(0, Math.min(1000000, params.nextXp)),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', safeUid, 'swapRequests', requestId), {
      ownerId: safeUid,
      courseId,
      peerName: params.course.peerName.slice(0, 100),
      courseTitle: params.course.title.slice(0, 140),
      offeredSkill: params.offeredSkill,
      requestedSkill: params.course.category,
      message: params.message.slice(0, 600),
      status: 'Pending',
      createdAtDate: todayIso,
      createdAt: serverTimestamp(),
    });
    if (!params.alreadyEnrolled) {
      batch.set(doc(db, 'users', safeUid, 'enrollments', courseId), {
        ownerId: safeUid,
        courseId,
        courseTitle: params.course.title.slice(0, 140),
        mode: 'swap',
        completedModuleIds: [],
        enrolledAt: todayIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}/swapRequests/${requestId}`);
  }
}

export async function updateModuleCompletion(
  uid: string,
  courseId: string,
  completedModuleIds: string[],
  nextXp: number
): Promise<void> {
  const safeUid = safeDocId(uid);
  const safeCourseId = safeDocId(courseId);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', safeUid, 'enrollments', safeCourseId), {
      completedModuleIds: completedModuleIds.slice(0, 12),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', safeUid), {
      xp: Math.max(0, Math.min(1000000, nextXp)),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}/enrollments/${safeCourseId}`);
  }
}

export async function syncWalletAndStreak(params: {
  uid: string;
  walletBalance: number;
  xp: number;
  streakDays: StreakDay[];
  currentDayIndex: number;
  checkedInToday: boolean;
  tx?: WalletTransaction;
}): Promise<void> {
  const safeUid = safeDocId(params.uid);
  const completedDays = params.streakDays.filter((d) => d.completed).map((d) => d.dayLabel);
  const streakXpMap: Record<string, number> = {};
  params.streakDays.forEach((d) => {
    if (d.completed) streakXpMap[d.dayLabel] = d.xpEarned;
  });

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', safeUid), {
      walletBalance: Math.max(0, Math.min(100000, params.walletBalance)),
      xp: Math.max(0, Math.min(1000000, params.xp)),
      streakCompletedDays: completedDays.slice(0, 7),
      streakXpMap,
      currentDayIndex: Math.max(0, Math.min(6, params.currentDayIndex)),
      checkedInToday: params.checkedInToday,
      updatedAt: serverTimestamp(),
    });
    if (params.tx) {
      const txId = safeDocId(params.tx.id);
      batch.set(doc(db, 'users', safeUid, 'transactions', txId), {
        ownerId: safeUid,
        label: params.tx.label.slice(0, 180),
        category: params.tx.category,
        amount: params.tx.amount,
        balanceAfter: Math.max(0, params.tx.balanceAfter),
        date: params.tx.date,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export async function saveAiInsight(
  uid: string,
  insight: Omit<AiInsightRecord, 'createdAtLabel'>
): Promise<void> {
  const safeUid = safeDocId(uid);
  const insightId = safeDocId(insight.id);

  try {
    await setDoc(doc(db, 'users', safeUid, 'aiInsights', insightId), {
      ownerId: safeUid,
      kind: insight.kind,
      title: insight.title.slice(0, 160),
      prompt: insight.prompt.slice(0, 500),
      content: insight.content.slice(0, 4000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${safeUid}/aiInsights/${insightId}`);
  }
}

export async function deleteAiInsight(uid: string, insightId: string): Promise<void> {
  const safeUid = safeDocId(uid);
  const safeInsightId = safeDocId(insightId);
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'aiInsights', safeInsightId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}/aiInsights/${safeInsightId}`);
  }
}

export async function recordStudySession(uid: string, session: StudySession): Promise<void> {
  const safeUid = safeDocId(uid);
  const safeSessionId = safeDocId(session.id);
  try {
    await setDoc(doc(db, 'users', safeUid, 'studySessions', safeSessionId), {
      ownerId: safeUid,
      skill: session.skill,
      label: session.label.slice(0, 140),
      durationMinutes: Math.max(1, Math.min(600, Math.round(session.durationMinutes))),
      dayLabel: session.dayLabel,
      date: session.date.slice(0, 30),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${safeUid}/studySessions/${safeSessionId}`);
  }
}

export async function deleteStudySession(uid: string, sessionId: string): Promise<void> {
  const safeUid = safeDocId(uid);
  const safeSessionId = safeDocId(sessionId);
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'studySessions', safeSessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}/studySessions/${safeSessionId}`);
  }
}
