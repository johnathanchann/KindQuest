# KindQuest

> A gamified utility that connects lonely university students through blind matching, 8-bit avatars, and real-world sidequests.

## The Problem

University students — especially international and isolated ones — face an epidemic of loneliness. Existing social apps fail because they:

- Rely on **visual bias** (swiping on faces)
- Create **chat purgatory** with no path to real connection
- Induce **social anxiety** instead of reducing it

## The Solution

KindQuest is a **"Gamified Utility"** — not a game, but a functional connection tool wrapped in a comforting 8-bit skin. Users connect based on **how they think and feel**, not how they look.

### Key Principles

| Principle | What It Means |
|---|---|
| **Blind Matching** | No photos. Users are matched on psychographic compatibility ("Neuro-Context") |
| **Digital Mask** | Customizable 8-bit avatars provide psychological safety for shy/anxious users |
| **Anti-Dopamine** | No infinite scroll. The app's goal is to get users *off* the app and into the real world |
| **Kindness-First** | Every interaction is scaffolded to reduce anxiety and maximize warmth |
| **Earned, Not Bought** | Avatar items come from real-world actions, never credit cards |

## Core User Journey

```
[Onboarding]          7-question "Vibe Check" — no typing, just picks
      |                     -> Generates Starter Avatar with 3 trait items
      v
[Blind Match]         Neuro-Context pairing (70% mirror / 30% complement)
      |                     -> See avatar + fuzzy resonance label, NOT a face
      |                     -> One match at a time. No swiping.
      v
[Chat Lobby]          Pixel-art room with Conversation Cards
      |                     -> 5 icebreaker prompts replace "hey what's up"
      |                     -> Free chat unlocks after 3 cards
      |                     -> Mini-games: shared canvas, would-you-rather, song swap
      v
[Sidequest]           Mutual opt-in after 3+ cards completed
      |                     -> 4 quest types: Study / Talk / Explore / Fun
      |                     -> Specific campus location + micro-challenge
      v
[Meetup]              QR code scan verifies both showed up
      |                     -> Real names revealed (the earned moment)
      |                     -> +150 XP + quest-specific avatar item
      v
[Party System]        Add to Party (persistent friends) or Part Ways
                            -> XP unlocks: group quests, custom quests, mentor status
```

## Design System: "Kind Vibe"

| Element | Approach |
|---|---|
| **Aesthetic** | Nostalgic 8-bit / Stardew Valley pixel art |
| **Palette** | Earth tones — Sage `#8fae8b`, Earth `#b5a48a`, Slate `#7a8b9a`, Cream `#f5f0e8` |
| **Forbidden colors** | No reds, neons, pure black/white — cortisol-lowering design |
| **Typography** | Pixel font for headings, clean sans-serif for body |
| **Animation** | Gentle ease-in/out, pixel micro-animations, no jarring transitions |
| **Sound** | All opt-in. Soft organic clicks, music box notifications |

### Anti-Addiction Patterns

- No infinite scroll — one match at a time
- No read receipts, no online status
- No streak mechanics — never punish absence
- Daily interaction cap (3 new Conversation Cards/day)
- Gentle exit nudge after 20 min in-app
- Session summary on close

## Avatar & Identity System

Users build a **Meta-Character** instead of a profile:

- **No face uploads** — 8-bit avatar only
- **Starter items** generated from onboarding answers (aura, head item, color palette)
- **Earned items** are trophies of real experiences:

| Item | Earned By | Signals |
|---|---|---|
| Coffee Badge | Talk Quest at a cafe | "I show up for conversations" |
| Trailblazer Boots | Explore Quest | "I'm up for adventures" |
| Scholar's Scroll | 3 Study Quests | "Reliable study partner" |
| Companion's Ring | 30 days in someone's Party | "I maintain friendships" |
| Mentor's Crown | Welcome 5 new users | "I help people feel at home" |

## Safety & Moderation

- **No photo sharing** in chat — blind stays blind until meetup
- **One-tap report** (shield icon, always accessible)
- **"I'm worried about this person"** report triggers priority review
- **Silent blocking** — blocked user sees match as "gracefully expired"
- **All quest locations are public campus spaces** (no off-campus at launch)
- **Daylight-preferred quests** (9AM–6PM default; evening unlocks at Level 5+)
- **In-quest check-in** at 30 min with discreet SOS option
- **No-show handling** — empathetic messaging, no public shame, internal cooldown after repeat offenses

## Launch Strategy: "The Monash Blitz"

- **Target:** International & isolated students at Monash University (Clayton Campus)
- **Geo-fenced** to ~2km radius of Clayton for match density
- **3-week guerrilla rollout:** mystery stickers → reveal posters → launch day scavenger hunt
- **Month 1 targets:** 300 sign-ups, >50% quest completion rate, >40% D7 retention

## Monetization Philosophy

**Free at launch. No ads. No data selling. No loot boxes. No paid cosmetics.**

Future (values-aligned only):
- University partnerships (B2B — student wellbeing tool)
- Sponsored quest locations (business pays, not user)
- Premium tier (extra match slot — never pay-to-win)

## Project Structure

```
KindQuest/
├── README.md              # This file — project overview
├── idea.md                # Full design strategy document (detailed specs)
├── docs/                  # Detailed design docs (created during build)
├── app/                   # Application source code
├── prisma/                # Database schema
└── public/                # Static assets & pixel art
```

## Tech Stack

> To be decided during the build phase. This repo is currently in the **design & strategy** stage.

## Status

- [x] Idea & design strategy
- [x] Onboarding flow design (7-question Vibe Check)
- [x] Avatar system design (starter items + earned loot table)
- [x] Matching algorithm design (Neuro-Context, 70/30 mirror/complement)
- [x] Sidequest mechanic design (trigger, quest types, no-show handling)
- [x] Chat & icebreaker design (Conversation Cards, mini-games, anti-toxicity)
- [x] Safety & moderation framework
- [x] Monetization philosophy
- [x] Launch strategy & success metrics
- [ ] Tech stack selection
- [ ] Build phase

## Open Design Questions

To be resolved through user testing:

1. Is 7 onboarding questions too many? (test 5-question variant)
2. Should Conversation Cards be time-limited?
3. Is one-match-at-a-time too restrictive? (test 1 vs 2 concurrent)
4. When should real names be revealed? (after quest vs after card phase)
5. How do Group Quests (Level 5+) work in a multi-person chat?
6. How aggressively should the app nudge toward quests?
7. Accessibility: screen reader support for 8-bit avatar descriptions

## License

TBD
