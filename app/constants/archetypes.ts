// Archetype mappings derived from Vibe Check answers
// Each archetype gets a label, description, and 3 starter avatar items

export type Archetype = {
  id: string;
  label: string;
  description: string;
  starterItems: string[]; // item IDs from avatar items
};

export const ARCHETYPES: Record<string, Archetype> = {
  deep_thinker: {
    id: 'deep_thinker',
    label: 'Deep Thinker',
    description: 'You live in your head — and it\'s a beautiful place.',
    starterItems: ['book', 'starry_eyes', 'cozy_scarf'],
  },
  social_explorer: {
    id: 'social_explorer',
    label: 'Social Explorer',
    description: 'The world is your playground — you just need a buddy.',
    starterItems: ['backpack', 'compass', 'sneakers'],
  },
  gentle_soul: {
    id: 'gentle_soul',
    label: 'Gentle Soul',
    description: 'You feel everything deeply — that\'s your superpower.',
    starterItems: ['heart_patch', 'soft_hat', 'warm_mug'],
  },
  creative_spark: {
    id: 'creative_spark',
    label: 'Creative Spark',
    description: 'Your mind lights up at 2am with ideas nobody else sees.',
    starterItems: ['paintbrush', 'headphones', 'sketchbook'],
  },
  steady_anchor: {
    id: 'steady_anchor',
    label: 'Steady Anchor',
    description: 'Calm, reliable, and exactly who people need right now.',
    starterItems: ['tea_cup', 'notebook', 'plant'],
  },
  quiet_adventurer: {
    id: 'quiet_adventurer',
    label: 'Quiet Adventurer',
    description: 'You crave new experiences — just at your own pace.',
    starterItems: ['camera', 'map', 'beanie'],
  },
};

// Map Vibe Check answer combinations to archetypes
// Primary driver: Q1 (recharge) + Q3 (2am thoughts) + Q7 (need)
export function deriveArchetype(answers: {
  q1Recharge: string;
  q3TwoAM: string;
  q7Need: string;
}): string {
  const { q1Recharge, q3TwoAM, q7Need } = answers;

  if (q3TwoAM === 'existential' && q1Recharge === 'solitude') return 'deep_thinker';
  if (q3TwoAM === 'creative') return 'creative_spark';
  if (q1Recharge === 'group' && q7Need === 'get_out') return 'social_explorer';
  if (q1Recharge === 'deep_convo' && q7Need === 'deep_convo') return 'gentle_soul';
  if (q3TwoAM === 'sleep' && q1Recharge !== 'group') return 'steady_anchor';
  if (q7Need === 'get_out' && q1Recharge === 'solitude') return 'quiet_adventurer';

  // Fallback based on Q7
  switch (q7Need) {
    case 'study': return 'steady_anchor';
    case 'deep_convo': return 'gentle_soul';
    case 'get_out': return 'social_explorer';
    case 'laugh': return 'creative_spark';
    default: return 'gentle_soul';
  }
}
