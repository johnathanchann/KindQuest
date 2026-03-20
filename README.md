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
| **Graduation Goal** | We succeed when you don't need us |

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
      |                     -> Group Quests (3-4 people) at Level 5
      |                     -> Custom Quests at Level 10
      v
[Mentor System]       Level 15 users welcome newcomers
                            -> The cycle continues
```

## Who We're Building For

| Persona | Situation | What KindQuest Gives Them |
|---|---|---|
| **Maya** — The Homesick International | 19, from Jakarta. Knows nobody. Eats lunch alone. | Avatar removes appearance barrier. Quest gives a reason beyond "I'm lonely." |
| **Jin** — The Anxious Commuter | 21, domestic. Commutes 50 min. Campus is an airport. | App initiates for him. Cards replace small talk. Study Quest = low pressure. |
| **Priya** — The Secretly Lonely Butterfly | 20, 400 followers, zero deep connections. | Blind match = anonymity to be vulnerable. Permission to go deep. |
| **Sam** — The Skeptic | 22, tried every app. Cynical but not hopeless. | Anti-addiction signals authenticity. Cards are interesting enough to earn 5 more minutes. |

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| **Frontend** | React Native (Expo) | Cross-platform, founder's React experience, Expo managed workflow |
| **Backend** | Supabase | Auth + Realtime + Storage + Edge Functions, all-in-one |
| **Database** | Supabase Postgres | Relational model, RLS for privacy, pgvector for future ML matching |
| **Real-time** | Supabase Realtime | Broadcast for card reveals, Presence for typing, Postgres Changes for match status |
| **Auth** | Supabase Auth | Magic link via .edu email, domain restriction |
| **Push** | Expo Notifications | Cross-platform, rate-limited to 2/day |
| **QR Verification** | expo-camera + crypto nonces | Mutual scan, tamper-proof |
| **Geo-fencing** | expo-location | Haversine distance, ~2km campus radius |
| **Deployment** | EAS Build (mobile) + Vercel (web) | Managed builds, auto-deploy |

## Design System: "Kind Vibe"

| Element | Approach |
|---|---|
| **Aesthetic** | Nostalgic 8-bit / Stardew Valley pixel art |
| **Palette** | Earth tones — Sage `#8fae8b`, Earth `#b5a48a`, Slate `#7a8b9a`, Cream `#f5f0e8` |
| **Forbidden colors** | No reds, neons, pure black/white — cortisol-lowering design |
| **Typography** | Pixel font for headings, clean sans-serif for body |
| **Animation** | Gentle ease-in/out, pixel micro-animations, floating lanterns not confetti |
| **Sound** | All opt-in. Soft organic clicks, music box chime notifications |
| **Voice** | Warm, calm, encouraging, honest. Never urgent, never corporate. |

### Anti-Addiction Patterns

- No infinite scroll — one match at a time
- No read receipts, no online status, no badge counts
- No streak mechanics — never punish absence
- Daily interaction cap (3 new Conversation Cards/day)
- Gentle exit nudge after 20 min in-app
- Max 2 push notifications per day

## Feature Roadmap

| Phase | Name | Focus |
|---|---|---|
| **1** | The First Quest | MVP — prove strangers will meet IRL through this mechanic |
| **2** | The Party Grows | Retention — Party system, Group Quests, Mentors, mini-games |
| **3** | New Worlds | Scale — multi-campus, university partnerships, sponsored quests |
| **4** | The Open World | Evolve — beyond university, city-level, community-created quests |

## Safety & Privacy

- **No photo sharing** in chat — blind stays blind until meetup
- **All quest locations are public campus spaces** (daylight preferred)
- **In-quest SOS** silently alerts campus security
- **Silent blocking** — blocked user sees match as "gracefully expired"
- **One `.edu` email per account** — no duplicate accounts
- **No data selling. No ad tracking. Full deletion on request.**
- **Loneliness score (Q6) is system-only** — never visible to any user

## Launch Strategy: "The Monash Blitz"

- **Target:** International & isolated students at Monash University (Clayton Campus)
- **Geo-fenced** to ~2km radius of Clayton for match density
- **3-week guerrilla rollout:** mystery stickers -> reveal posters -> launch day scavenger hunt
- **Month 1 targets:** 300 sign-ups, >50% quest completion rate, >40% D7 retention
- **North star metric:** Real-world meetups completed > app engagement time

## Project Structure

```
KindQuest/
├── README.md                              # This file
├── idea.md                                # Full design strategy (~800 lines)
├── docs/
│   └── research/                          # AI startup simulation research
│       ├── startup-simulation-synthesis.md # Combined findings & decisions
│       ├── ux-persona-simulation.md       # 49KB persona walk-throughs
│       ├── tech-architecture.md           # Stack, schema, API, algorithms
│       └── repo-analysis.md              # Codebase analysis
├── app/                                   # React Native (Expo) app
│   ├── app/                               # Expo Router screens
│   │   ├── (auth)/                        # Login, verify
│   │   ├── (onboarding)/                  # Vibe Check, avatar, comfort prefs
│   │   └── (main)/                        # Home, chat, quest, profile
│   ├── components/                        # avatar/, cards/, chat/, quest/, ui/
│   ├── lib/                               # supabase, matching, geo, notifications
│   ├── hooks/                             # useMatch, useChat, useQuest, useAvatar
│   ├── constants/                         # colors, cards, quests
│   └── assets/                            # sprites, rooms, items
├── supabase/
│   ├── migrations/                        # SQL migrations
│   ├── functions/                         # Edge functions
│   └── seed.sql                           # Campus, locations, items seed data
└── web/                                   # Next.js landing page (optional)
```

## Status

### Design (Complete)
- [x] Core user journey (Hero's Path)
- [x] Onboarding flow (7-question Vibe Check + avatar generation)
- [x] Matching algorithm (Neuro-Context, 70/30 mirror/complement)
- [x] Chat system (Conversation Cards, mini-games, anti-toxicity)
- [x] Sidequest mechanics (trigger, 4 quest types, scheduling, no-show handling)
- [x] Reward loop (XP, leveling, earned avatar items)
- [x] Group Quests (Level 5+ — anchor pair + strangers)
- [x] Mentor system (Level 15+ — welcoming new users)
- [x] Design system (palette, typography, animation, sound)
- [x] Voice & tone guide (key phrases, error states, brand personality)
- [x] Safety & moderation (reporting, blocking, safe meetup, SOS)
- [x] Privacy architecture (data inventory, deletion, zero-tracking)
- [x] User personas (Maya, Jin, Priya, Sam)
- [x] Emotional journey map (anxiety/trust curves across each stage)
- [x] Retention strategy (weekly rhythm, Chapters, Social Snowball)
- [x] Notification strategy (types, timing, hard rules)
- [x] Competitive analysis & moat
- [x] Edge cases & failure modes (small pool, manipulation, accessibility, cultural sensitivity)
- [x] Monetization philosophy
- [x] Launch strategy & success metrics
- [x] Feature roadmap (4 phases)
- [x] Cultural design principles (Three Laws, Graduation Philosophy)

### Research (Complete)
- [x] UX persona simulations — 4 personas walked through entire journey (49KB report)
- [x] Tech stack selection — React Native (Expo) + Supabase
- [x] Database schema — 19 Prisma models (Users, Matches, Chat, Quests, Party, Safety)
- [x] API architecture — Auth, Onboarding, Matching, Chat, Quest, Party, Moderation
- [x] Matching algorithm — Neuro-Context vector encoding + cosine similarity + safety gating
- [x] Real-time architecture — Supabase Realtime for card reveals, chat, quest verification
- [x] MVP scope cut — Core features identified, Phase 2 deferred
- [x] Critical UX fixes identified — Q6 labels, gender prefs, onboarding persistence, quest locations, cultural avatars
- [ ] Market research — competitive landscape, SWOT, TAM/SAM/SOM (in progress)
- [ ] Growth psychology — behavioral audit, Octalysis, funnel modeling (in progress)

### Build (In Progress)
- [x] Tech stack decided (Expo + Supabase)
- [x] Database schema designed (19 tables + RLS policies)
- [x] Project structure designed
- [x] Initialize Expo project (SDK 55, TypeScript, Expo Router)
- [x] Supabase SQL migration (001_initial_schema.sql — all tables, RLS, triggers)
- [x] Seed data (Monash Clayton campus, 12 locations, 27 avatar items)
- [x] Auth flow (magic link login, .edu domain validation)
- [x] Vibe Check onboarding (7 questions with localStorage persistence)
- [x] Comfort preferences (gender pref, location comfort — UX fixes applied)
- [x] Avatar screen (archetype derivation, starter items)
- [x] Matching algorithm (7D vector encoding, cosine similarity, loneliness boost)
- [x] Home screen (match display, waiting state, realtime subscription)
- [x] Chat screen (Conversation Cards with simultaneous reveal, free chat after 3 cards)
- [x] Quest screen (4 types, QR verification, cancel safety net, rewards)
- [x] Profile screen (XP, level, stats)
- [x] Design system constants (Kind Vibe colors, 30 card prompts, quest definitions, campus data)
- [ ] Set up Supabase project (create instance, run migration)
- [ ] Supabase Edge Functions (match, verify-qr, moderate)
- [ ] Push notifications (expo-notifications)
- [ ] Pixel art assets (avatar sprites, room backgrounds)
- [ ] Polish (animations, sounds, responsive)
- [ ] Beta testing with 10-20 Monash students

## License

TBD
