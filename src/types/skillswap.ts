export type SkillCategory =
  | 'Java'
  | 'UI/UX'
  | 'Photography'
  | 'Python'
  | 'Media Editing'
  | '3D Design';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Applied';

export type NavTab =
  | 'discover'
  | 'matches'
  | 'analytics'
  | 'arena'
  | 'ai'
  | 'progress'
  | 'wallet'
  | 'about';

export type PlateVariant = 'timeline' | 'structures' | 'grid' | 'automation';

export interface CourseModule {
  id: string;
  title: string;
  duration: string;
  summary: string;
}

export interface PeerCourse {
  id: string;
  ownerId?: string;
  title: string;
  category: SkillCategory;
  seekingSkill: SkillCategory;
  peerName: string;
  peerDepartment: string;
  peerYear: string;
  level: SkillLevel;
  format: 'In-Person Studio' | 'Campus Library' | 'Live Screen Share';
  sessionCount: number;
  totalMinutes: number;
  credits: number;
  rating: number;
  description: string;
  outcome: string;
  imageUrl?: string;
  plateVariant?: PlateVariant;
  modules: CourseModule[];
  isUserCreated?: boolean;
  isSeed?: boolean;
}

export interface EnrolledCourse {
  courseId: string;
  courseTitle?: string;
  enrolledAt: string;
  completedModuleIds: string[];
  mode: 'credits' | 'swap';
}

export interface SwapRequest {
  id: string;
  courseId: string;
  peerName: string;
  courseTitle: string;
  offeredSkill: SkillCategory;
  requestedSkill: SkillCategory;
  message: string;
  createdAt: string;
  status: 'Pending' | 'Accepted' | 'Simulated Pending' | 'Accepted (Demo)';
}

export interface WalletTransaction {
  id: string;
  date: string;
  label: string;
  category: 'Earned' | 'Spent' | 'Bonus';
  amount: number;
  balanceAfter: number;
}

export interface StreakDay {
  dayLabel: string;
  completed: boolean;
  xpEarned: number;
}

export interface AiInsightRecord {
  id: string;
  kind: 'match' | 'coach';
  title: string;
  prompt: string;
  content: string;
  createdAtLabel: string;
}

export interface StudySession {
  id: string;
  skill: SkillCategory;
  label: string;
  durationMinutes: number;
  dayLabel: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  date: string;
}

export interface UserSkillProfile {
  name: string;
  email?: string;
  photoURL?: string;
  program: string;
  teachingSkills: SkillCategory[];
  learningGoals: SkillCategory[];
}

export interface SkillSwapState {
  profile: UserSkillProfile;
  courses: PeerCourse[];
  savedCourseIds: string[];
  enrollments: EnrolledCourse[];
  swapRequests: SwapRequest[];
  walletBalance: number;
  transactions: WalletTransaction[];
  xp: number;
  streakDays: StreakDay[];
  checkedInToday: boolean;
  currentDayIndex: number; // 0 = Mon .. 6 = Sun
}
