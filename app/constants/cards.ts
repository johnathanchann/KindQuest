// Conversation Card prompts for the Chat Lobby
// 5 icebreaker cards per match, replacing "hey what's up"
// Categories: Light, Medium, Deep — escalating vulnerability

export type CardCategory = 'light' | 'medium' | 'deep';

export type ConversationCardPrompt = {
  id: string;
  prompt: string;
  category: CardCategory;
};

// Light cards — safe, fun, low-stakes
const LIGHT_CARDS: ConversationCardPrompt[] = [
  { id: 'l1', prompt: 'What\'s a comfort food that reminds you of home?', category: 'light' },
  { id: 'l2', prompt: 'What song have you had on repeat lately?', category: 'light' },
  { id: 'l3', prompt: 'If you could teleport anywhere right now, where?', category: 'light' },
  { id: 'l4', prompt: 'What\'s the last thing that made you laugh out loud?', category: 'light' },
  { id: 'l5', prompt: 'Describe your ideal lazy Sunday in 3 words.', category: 'light' },
  { id: 'l6', prompt: 'What\'s a small thing that always makes your day better?', category: 'light' },
  { id: 'l7', prompt: 'What\'s the most random skill you have?', category: 'light' },
  { id: 'l8', prompt: 'Coffee, tea, or something else entirely?', category: 'light' },
  { id: 'l9', prompt: 'What show or movie could you rewatch forever?', category: 'light' },
  { id: 'l10', prompt: 'What\'s your go-to order at your favorite restaurant?', category: 'light' },
];

// Medium cards — a bit more personal, builds connection
const MEDIUM_CARDS: ConversationCardPrompt[] = [
  { id: 'm1', prompt: 'What\'s something you\'re quietly proud of?', category: 'medium' },
  { id: 'm2', prompt: 'What does a perfect Friday night look like for you?', category: 'medium' },
  { id: 'm3', prompt: 'What\'s one thing you wish more people knew about you?', category: 'medium' },
  { id: 'm4', prompt: 'What subject could you talk about for hours?', category: 'medium' },
  { id: 'm5', prompt: 'What\'s the best piece of advice you\'ve ever received?', category: 'medium' },
  { id: 'm6', prompt: 'What\'s something you\'ve changed your mind about recently?', category: 'medium' },
  { id: 'm7', prompt: 'What does "home" feel like to you?', category: 'medium' },
  { id: 'm8', prompt: 'What\'s a goal you\'re working toward right now?', category: 'medium' },
  { id: 'm9', prompt: 'If you could have dinner with anyone (alive or not), who?', category: 'medium' },
  { id: 'm10', prompt: 'What\'s one thing that always calms you down?', category: 'medium' },
];

// Deep cards — vulnerability, real connection (unlocked after 3 cards)
const DEEP_CARDS: ConversationCardPrompt[] = [
  { id: 'd1', prompt: 'What\'s something you miss that you didn\'t expect to?', category: 'deep' },
  { id: 'd2', prompt: 'When do you feel most like yourself?', category: 'deep' },
  { id: 'd3', prompt: 'What\'s a fear you\'re learning to be okay with?', category: 'deep' },
  { id: 'd4', prompt: 'What does friendship mean to you — really?', category: 'deep' },
  { id: 'd5', prompt: 'What\'s something you wish someone would ask you?', category: 'deep' },
  { id: 'd6', prompt: 'What keeps you going on hard days?', category: 'deep' },
  { id: 'd7', prompt: 'If you could tell your younger self one thing, what?', category: 'deep' },
  { id: 'd8', prompt: 'What\'s a moment that changed how you see the world?', category: 'deep' },
  { id: 'd9', prompt: 'What do you need more of in your life right now?', category: 'deep' },
  { id: 'd10', prompt: 'What would you want someone to know about you before meeting IRL?', category: 'deep' },
];

export const ALL_CARDS = [...LIGHT_CARDS, ...MEDIUM_CARDS, ...DEEP_CARDS];

// Select 5 cards for a match: 2 light, 2 medium, 1 deep
export function selectCardsForMatch(): ConversationCardPrompt[] {
  const shuffle = <T>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);
  return [
    ...shuffle(LIGHT_CARDS).slice(0, 2),
    ...shuffle(MEDIUM_CARDS).slice(0, 2),
    ...shuffle(DEEP_CARDS).slice(0, 1),
  ];
}
