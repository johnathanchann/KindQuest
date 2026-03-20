import { LEVEL_THRESHOLDS, getLevelFromXP } from '@/constants/quests';

export type XPEvent = {
  type: 'quest_complete' | 'card_reveal' | 'first_message' | 'party_join';
  amount: number;
};

export const XP_REWARDS: Record<XPEvent['type'], number> = {
  quest_complete: 150,
  card_reveal: 10,
  first_message: 5,
  party_join: 25,
};

export function calculateNewXP(currentXP: number, event: XPEvent['type']): {
  newXP: number;
  leveledUp: boolean;
  newLevel: number;
} {
  const amount = XP_REWARDS[event];
  const newXP = currentXP + amount;
  const oldLevel = getLevelFromXP(currentXP);
  const newLevel = getLevelFromXP(newXP);
  return {
    newXP,
    leveledUp: newLevel > oldLevel,
    newLevel,
  };
}
