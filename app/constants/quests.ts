// Quest type definitions for real-world sidequests
// 4 types mapped to Q7 (What do you need right now?)

export type QuestType = 'study' | 'talk' | 'explore' | 'fun';

export type QuestDefinition = {
  type: QuestType;
  label: string;
  description: string;
  duration: string;
  microChallenge: string;
  preferredLocationTypes: string[];
  xpReward: number;
  avatarItemReward: string; // item ID
};

export const QUEST_DEFINITIONS: Record<QuestType, QuestDefinition> = {
  study: {
    type: 'study',
    label: 'Study Quest',
    description: 'Find a study spot together. No pressure — just parallel vibes.',
    duration: '30-60 min',
    microChallenge: 'Share one thing you learned today before leaving.',
    preferredLocationTypes: ['library', 'study_space', 'cafe'],
    xpReward: 150,
    avatarItemReward: 'study_lamp',
  },
  talk: {
    type: 'talk',
    label: 'Talk Quest',
    description: 'Grab a drink and dive into a real conversation.',
    duration: '30-45 min',
    microChallenge: 'Ask one question you\'ve never asked anyone before.',
    preferredLocationTypes: ['cafe', 'park_bench', 'campus_green'],
    xpReward: 150,
    avatarItemReward: 'chat_bubble',
  },
  explore: {
    type: 'explore',
    label: 'Explore Quest',
    description: 'Walk somewhere on campus you\'ve never been.',
    duration: '20-40 min',
    microChallenge: 'Find something unexpected and point it out to each other.',
    preferredLocationTypes: ['campus_landmark', 'garden', 'art_installation'],
    xpReward: 175,
    avatarItemReward: 'compass_badge',
  },
  fun: {
    type: 'fun',
    label: 'Fun Quest',
    description: 'Do something lighthearted together. Games, creativity, silliness welcome.',
    duration: '20-45 min',
    microChallenge: 'Make each other laugh at least once.',
    preferredLocationTypes: ['rec_center', 'campus_green', 'common_room'],
    xpReward: 150,
    avatarItemReward: 'party_hat',
  },
};

// XP level thresholds
export const LEVEL_THRESHOLDS = [
  0,     // Level 1
  150,   // Level 2
  350,   // Level 3
  600,   // Level 4
  900,   // Level 5 — Group Quests unlock (Phase 2)
  1250,  // Level 6
  1650,  // Level 7
  2100,  // Level 8
  2600,  // Level 9
  3150,  // Level 10 — Custom Quests unlock (Phase 2)
  3750,  // Level 11
  4400,  // Level 12
  5100,  // Level 13
  5850,  // Level 14
  6650,  // Level 15 — Mentor system unlock (Phase 2)
];

export function getLevelFromXP(xp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) return i + 1;
  }
  return 1;
}

export function getXPProgress(xp: number): { current: number; next: number; progress: number } {
  const level = getLevelFromXP(xp);
  const current = LEVEL_THRESHOLDS[level - 1] ?? 0;
  const next = LEVEL_THRESHOLDS[level] ?? current + 1000;
  const progress = (xp - current) / (next - current);
  return { current, next, progress: Math.min(1, Math.max(0, progress)) };
}
