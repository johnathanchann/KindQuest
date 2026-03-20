// KindQuest "Kind Vibe" Design System
// Earth tones — cortisol-lowering, warm, safe
// No reds, neons, pure black, pure white

export const Colors = {
  sage: '#8fae8b',      // Primary — growth, calm
  sageDark: '#6b8a67',  // Primary pressed/active
  sageLight: '#b5cfb2', // Primary subtle backgrounds
  earth: '#b5a48a',     // Secondary — warmth, ground
  earthDark: '#9a8a70',
  earthLight: '#d4c8b4',
  slate: '#7a8b9a',     // Tertiary — trust, depth
  slateDark: '#5f6f7e',
  slateLight: '#a5b3bf',
  cream: '#f5f0e8',     // Background — soft, safe
  creamDark: '#e8e0d4',
  dark: '#3a3a3a',      // Text — not pure black
  darkLight: '#5a5a5a', // Secondary text
  gold: '#c4a66a',      // Achievement, XP, rewards
  goldLight: '#dbc48e',
  white: '#faf8f4',     // Card backgrounds — not pure white
  danger: '#c47a6a',    // Muted red for destructive actions only
  success: '#7aad76',   // Muted green for confirmations
} as const;

export type ColorKey = keyof typeof Colors;
