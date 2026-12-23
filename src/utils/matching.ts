import { PeerCourse, StreakDay, UserSkillProfile } from '../types/skillswap';

export interface MatchBreakdown {
  score: number;
  label: 'Mutual Match' | 'Learning Fit' | 'Teaching Fit' | 'Explore';
  teachesWhatYouWant: boolean;
  wantsWhatYouTeach: boolean;
  explanation: string;
}

export function computePeerMatch(
  course: PeerCourse,
  profile: UserSkillProfile
): MatchBreakdown {
  const teachesWhatYouWant = profile.learningGoals.includes(course.category);
  const wantsWhatYouTeach = profile.teachingSkills.includes(course.seekingSkill);

  if (teachesWhatYouWant && wantsWhatYouTeach) {
    return {
      score: 96,
      label: 'Mutual Match',
      teachesWhatYouWant,
      wantsWhatYouTeach,
      explanation: `They teach ${course.category} (in your goals) and seek ${course.seekingSkill} (one of your skills).`,
    };
  }

  if (teachesWhatYouWant) {
    return {
      score: 74,
      label: 'Learning Fit',
      teachesWhatYouWant,
      wantsWhatYouTeach,
      explanation: `They teach ${course.category}, which matches your learning goal. They seek ${course.seekingSkill} in return.`,
    };
  }

  if (wantsWhatYouTeach) {
    return {
      score: 58,
      label: 'Teaching Fit',
      teachesWhatYouWant,
      wantsWhatYouTeach,
      explanation: `They are looking for ${course.seekingSkill}, which you can teach in exchange for ${course.category}.`,
    };
  }

  return {
    score: 32,
    label: 'Explore',
    teachesWhatYouWant,
    wantsWhatYouTeach,
    explanation: `Outside your current selections — available anytime using simulated credits or open peer swap.`,
  };
}

export function computeActiveStreak(streakDays: StreakDay[], currentDayIndex: number): number {
  let count = 0;
  for (let i = currentDayIndex; i >= 0; i -= 1) {
    if (streakDays[i]?.completed) {
      count += 1;
    } else if (i === currentDayIndex) {
      // Allow active streak to remain visible before today's check-in
      continue;
    } else {
      break;
    }
  }
  return count;
}

export function getXpTier(xp: number): {
  level: number;
  title: string;
  currentMin: number;
  nextMax: number;
  percent: number;
} {
  if (xp < 300) {
    return { level: 1, title: 'Curious Learner', currentMin: 0, nextMax: 300, percent: Math.round((xp / 300) * 100) };
  }
  if (xp < 600) {
    return { level: 2, title: 'Peer Contributor', currentMin: 300, nextMax: 600, percent: Math.round(((xp - 300) / 300) * 100) };
  }
  if (xp < 1000) {
    return { level: 3, title: 'Study Mentor', currentMin: 600, nextMax: 1000, percent: Math.round(((xp - 600) / 400) * 100) };
  }
  if (xp < 1500) {
    return { level: 4, title: 'Studio Lead', currentMin: 1000, nextMax: 1500, percent: Math.round(((xp - 1000) / 500) * 100) };
  }
  return { level: 5, title: 'Community Fellow', currentMin: 1500, nextMax: 2000, percent: Math.min(100, Math.round(((xp - 1500) / 500) * 100)) };
}

export function formatMinutes(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatDateLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
