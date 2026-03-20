# KindQuest MVP Design Spec

**Date:** 2026-03-20
**Status:** Approved (simulation-validated)
**Platform:** Expo (React Native) — cross-platform iOS + Android
**Backend:** Supabase (Postgres + Auth + Realtime + Edge Functions + Storage)
**ORM:** Supabase client SDK (direct Postgres via RLS)
**Target:** 300 users, Monash University Clayton Campus, Melbourne AU

---

## 1. Problem Statement

University students face an epidemic of loneliness. Existing social apps fail because they rely on visual bias, create chat purgatory, and induce social anxiety. KindQuest connects lonely students through blind psychographic matching, 8-bit avatars, and real-world sidequests.

## 2. Platform Decision

**Expo (React Native) — native mobile app** validated by persona simulations and market reality:

- **Why native:** University students live on their phones — a social app must feel native, sit on the home screen, and send real push notifications. Web Push on iOS is unreliable. "Add to home screen" has near-zero adoption among Gen-Z. Students expect an App Store install.
- **Why Expo:** Managed workflow eliminates native build complexity. Expo Router provides file-based navigation. EAS Build handles iOS/Android builds in the cloud. OTA updates via expo-updates for fast iteration.
- **Key native capabilities:** expo-camera (QR scanning), expo-location (geo-fencing), expo-notifications (real push), expo-haptics (tactile feedback for card reveals), expo-secure-store (token/key storage).

### Native Capabilities

| Feature | Technology |
|---|---|
| Push notifications | expo-notifications (native APNs/FCM) |
| QR camera scanning | expo-camera |
| Geo-fencing | expo-location (Haversine) |
| Haptic feedback | expo-haptics |
| Secure storage | expo-secure-store |
| Animations | react-native-reanimated |

## 3. Architecture

```
┌──────────────────────────────────────┐
│         Browser (Next.js PWA)        │
│  ┌──────────┐  ┌──────────────────┐  │
│  │ App Router│  │ Service Worker   │  │
│  │ (SSR+CSR) │  │ (Push + Cache)  │  │
│  └─────┬─────┘  └────────┬────────┘  │
│        │                  │           │
└────────┼──────────────────┼───────────┘
         │                  │
    ┌────▼──────────────────▼────┐
    │      Supabase Platform     │
    │  ┌──────┐ ┌──────────────┐ │
    │  │ Auth │ │   Realtime   │ │
    │  │(.edu)│ │(Broadcast +  │ │
    │  │      │ │ PG Changes)  │ │
    │  └──────┘ └──────────────┘ │
    │  ┌──────────┐ ┌──────────┐ │
    │  │ Postgres │ │  Storage │ │
    │  │(19 tables│ │ (sprites)│ │
    │  │ + RLS)   │ │          │ │
    │  └──────────┘ └──────────┘ │
    │  ┌──────────────────────┐  │
    │  │   Edge Functions     │  │
    │  │ match | qr | moderate│  │
    │  └──────────────────────┘  │
    └────────────────────────────┘
```

### Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router) | 15.x |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 4.x |
| Animation | Framer Motion | 11.x |
| ORM | Prisma | 6.x |
| Backend | Supabase | Latest |
| Auth | Supabase Auth (magic link) | - |
| Real-time | Supabase Realtime | - |
| QR Scanning | html5-qrcode | Latest |
| Push | Web Push API + service worker | - |
| Geo | navigator.geolocation | - |
| Fonts | Press Start 2P + Inter | - |
| Deploy | Vercel | - |

## 4. Database Schema

19 Prisma models. Full schema in `docs/research/tech-architecture.md`. Key models summarized:

### Core Models

```
User
  ├── VibeCheck (7 answers + matchVector + archetypeLabel)
  ├── Profile (generatedTitle, campusId)
  ├── ComfortPreferences (genderPref, avoidBars, avoidOutdoor)
  ├── Avatar (equippedItems JSON)
  └── AvatarItemOwnership[] (earned items)

Match
  ├── user1, user2
  ├── compatibilityScore, resonanceLabel
  ├── status: waiting | active | quest_ready | completed | expired
  ├── ChatRoom
  │   ├── Message[] (text, sender, timestamp)
  │   └── ConversationCard[] (prompt, revealedAt, responses)
  └── Quest
      ├── type: study | talk | explore | fun
      ├── CampusLocation (name, lat, lng, type)
      ├── QuestParticipant[] (arrived, verifiedAt)
      └── QuestVerification (nonce, scans)

Party
  └── PartyMember[] (user, role, joinedAt)

Campus
  └── CampusLocation[] (name, lat, lng, type, comfortTags)
```

### Row-Level Security (RLS)

- Users can only read their own profile, matches, messages
- Loneliness score (Q6) is system-only: no RLS policy exposes it to any user
- Blocked users see matches as "gracefully expired"
- Quest locations filtered by user comfort preferences

## 5. User Journey (MVP Scope)

### 5.1 Auth Flow

1. User lands on `/` (marketing landing page)
2. Clicks "Begin Your Quest" → `/auth/login`
3. Enters `.edu` email → client validates domain → Supabase `signInWithOtp`
4. Receives magic link → clicks → `/auth/verify` callback
5. Supabase session established → redirect to `/onboarding/vibe-check`

**Constraint:** Only `monash.edu` domain for Monash pilot. Configurable per campus.

### 5.2 Onboarding: Vibe Check

7 questions, one at a time, tap-to-select (no typing):

| # | Question | Options | Encoding |
|---|----------|---------|----------|
| Q1 | How do you recharge? | Solitude / Group hangout / Deep 1-on-1 | Introversion axis |
| Q2 | Friend is upset — you? | Give advice / Just listen / Make them laugh | Empathy style |
| Q3 | 2am thoughts? | Existential / Creative ideas / Worry / Sleep | Cognitive mode |
| Q4 | Perfect weekend? | Explore somewhere new / Cozy at home / Depends on mood | Energy axis |
| Q5 | Pick a vibe | Rain on window / Campfire / Sunrise hike / Night market | Aesthetic resonance |
| Q6 | How's your social battery? | "Could use company" ↔ "Feeling good" (slider) | Loneliness (system-only) |
| Q7 | What do you need right now? | Study buddy / Deep conversation / Get out more / Just laugh | Immediate need |

**Critical UX fixes applied:**
- Q6: No "lonely" label. Uses "Could use company" ↔ "Feeling good" (from UX simulation finding)
- Each answer saved to `localStorage` immediately (Jin's train signal drop fix)
- Gender/comfort preferences as Step 8 (not optional post-setup — Maya's cultural safety fix)

### 5.3 Avatar Generation

After Vibe Check:
1. System generates starter avatar based on archetype
2. User sees 8-bit pixel avatar with 3 trait items (e.g., Deep Thinker gets book + starry eyes + cozy scarf)
3. Cultural items available in starter set (hijab, turban, headwear — UX fix)
4. User can customize colors/items from starter set
5. Avatar saved to `User.avatar`

### 5.4 Blind Matching

1. User completes onboarding → enters matching pool
2. Edge Function runs matching algorithm:
   - Encode Vibe Check → 7D vector
   - Cosine similarity against all users in pool
   - 70% mirror (similar) / 30% complement (different on energy axis)
   - Safety gating: respect comfort preferences (gender, etc.)
   - Return best match
3. Both users see: partner's avatar + fuzzy resonance label (e.g., "Kindred Spirit — 78%")
4. **One match at a time.** No swiping. No browsing.
5. If no match available: "Waiting for your match..." with gentle pixel animation

### 5.5 Chat: Conversation Cards

1. Match activates → users enter Chat Lobby (`/chat/[matchId]`)
2. Pixel-art room background
3. **5 icebreaker Conversation Cards** replace "hey what's up"
4. Cards are simultaneous reveal:
   - Both users see prompt (e.g., "What's a comfort food that reminds you of home?")
   - Both write answer → tap "Reveal"
   - Answers flip simultaneously (Supabase Realtime Broadcast)
   - This is the "most delightful moment" per persona simulations
5. After 3 cards completed → free text chat unlocks
6. Daily cap: 3 new cards per day (anti-addiction)
7. No read receipts, no online status, no typing indicator beyond card reveal

### 5.6 Sidequest

1. After 3+ cards completed → "Ready for a Sidequest?" mutual opt-in
2. 4 quest types based on Q7 answer affinity:
   - **Study Quest:** Library/study space, bring notes, 30-min parallel study
   - **Talk Quest:** Cafe (not bar — UX fix), structured conversation prompt
   - **Explore Quest:** Campus landmark walk, micro-challenge
   - **Fun Quest:** Game, creative activity, campus event
3. System suggests specific campus location (filtered by comfort prefs)
4. Both agree on time slot
5. Cancel anytime, no penalty (safety net — UX fix)

### 5.7 QR Verification + Meetup

1. Both arrive at location
2. Each user's app shows unique QR code (crypto nonce)
3. Users scan each other's QR → Edge Function validates both nonces
4. **Real names revealed** (the earned moment)
5. +150 XP + quest-specific avatar item
6. Option: "Add to Party" (persistent friends) or "Part Ways"

### 5.8 Post-Quest

- XP accumulates → level up (Level 1-15 in MVP)
- Avatar items earned from quests (never purchased)
- Party members visible on profile
- New match available after quest completion or match expiry (7 days inactive)

## 6. Safety & Privacy

- **No photo sharing** in chat
- **All quest locations are public campus spaces** (daylight preferred)
- **In-quest SOS** button silently alerts campus security contact
- **Silent blocking** — blocked user sees match as "gracefully expired"
- **One .edu email per account**
- **No data selling. No ad tracking. Full deletion on request.**
- **Loneliness score (Q6) is system-only** — never visible to any user
- **Reported users reviewed within 24h** — 3-strike system

## 7. Notification Strategy

- **Web Push** via service worker
- Max 2 notifications per day (hard limit)
- Types: "You have a new match!", "Your partner revealed a card!", "Quest reminder: tomorrow at 2pm"
- Fallback: email notification for users who haven't enabled Web Push
- Never: streak reminders, FOMO messages, badge counts

## 8. Design System: "Kind Vibe"

### Palette
```
--sage:    #8fae8b    (primary — growth, calm)
--earth:   #b5a48a    (secondary — warmth, ground)
--slate:   #7a8b9a    (tertiary — trust, depth)
--cream:   #f5f0e8    (background — soft, safe)
--dark:    #3a3a3a    (text — not pure black)
--accent:  #c4a66a    (gold — achievement, XP)
```

**Forbidden:** No reds, neons, pure black, pure white. Cortisol-lowering design.

### Typography
- **Headings:** Press Start 2P (pixel font, 8-bit nostalgia)
- **Body:** Inter (clean, readable, accessible)

### Animation Principles
- Gentle ease-in/out (200-400ms)
- Pixel micro-animations (avatar bounce, floating lanterns)
- Card reveal: flip animation with sparkle particles
- No confetti, no flashy transitions
- Framer Motion for all animations

### Sound (all opt-in)
- Soft organic click on button press
- Music box chime for notifications
- Gentle "ding" on card reveal
- No background music by default

## 9. MVP Scope Boundary

### In MVP (Phase 1)
- Auth (magic link, .edu)
- Onboarding (Vibe Check + Avatar + Comfort Prefs)
- Matching (Neuro-Context algorithm)
- Chat (Conversation Cards + free text)
- Sidequests (4 types + QR verify)
- XP/Leveling (1-15)
- Web Push notifications
- Geo-fencing (Monash Clayton ~2km)
- PWA install prompt
- Basic reporting/blocking
- Landing page

### Deferred (Phase 2+)
- Mini-games (shared canvas, would-you-rather, song swap)
- Party system (persistent friend groups)
- Group Quests (3-4 people, Level 5+)
- Mentor system (Level 15+, welcoming newcomers)
- Custom Quests (Level 10+)
- Multi-campus support
- Native mobile app (Expo)
- Advanced analytics dashboard
- University partnership portal

## 10. Success Metrics (Month 1)

| Metric | Target |
|---|---|
| Sign-ups | 300 |
| Quest completion rate | >50% |
| D7 retention | >40% |
| Average cards exchanged per match | >4 |
| Real-world meetups completed | North star metric |
| Time in-app per session | <20 min (anti-addiction success) |

## 11. Project Structure

```
KindQuest/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout + PWA meta + Kind Vibe theme
│   ├── page.tsx                  # Landing page
│   ├── manifest.json             # PWA manifest
│   ├── (auth)/
│   │   ├── login/page.tsx        # .edu email input + magic link send
│   │   └── verify/page.tsx       # Magic link callback
│   ├── (onboarding)/
│   │   ├── layout.tsx            # Onboarding progress bar
│   │   ├── vibe-check/page.tsx   # 7 questions, one at a time
│   │   ├── avatar/page.tsx       # Starter avatar generation + customization
│   │   └── comfort/page.tsx      # Gender pref, location comfort (Step 8)
│   └── (main)/
│       ├── layout.tsx            # Authenticated layout + nav
│       ├── home/page.tsx         # Current match display or waiting state
│       ├── chat/[matchId]/page.tsx # Cards + free chat
│       ├── quest/[questId]/page.tsx # Quest details + QR scan
│       └── profile/page.tsx      # Avatar, XP, level, party, settings
├── components/
│   ├── ui/                       # Button, Card, Input, Modal, ProgressBar
│   ├── avatar/                   # PixelAvatar, AvatarBuilder, AvatarItem
│   ├── cards/                    # ConversationCard, CardReveal, CardPrompt
│   ├── chat/                     # ChatBubble, ChatRoom, MessageInput
│   ├── quest/                    # QuestCard, QRScanner, QRGenerator, QuestMap
│   └── onboarding/              # VibeQuestion, LonelinessSlider, AnswerOption
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # createBrowserClient
│   │   ├── server.ts             # createServerClient
│   │   └── middleware.ts         # Auth middleware for protected routes
│   ├── matching.ts               # Vector encoding, cosine similarity, safety gating
│   ├── geo.ts                    # Haversine distance, campus boundary check
│   ├── notifications.ts          # Web Push subscription + send
│   ├── qr.ts                     # Nonce generation, QR encode/decode
│   └── xp.ts                     # XP calculation, level thresholds
├── hooks/
│   ├── useMatch.ts               # Current match state + realtime subscription
│   ├── useChat.ts                # Messages + card reveals via Realtime
│   ├── useQuest.ts               # Quest state + verification
│   ├── useAvatar.ts              # Avatar items + customization
│   └── useOnboarding.ts          # localStorage persistence + progress
├── constants/
│   ├── colors.ts                 # Kind Vibe palette
│   ├── cards.ts                  # 50+ conversation card prompts
│   ├── quests.ts                 # Quest type definitions
│   ├── archetypes.ts             # Avatar archetype mappings
│   └── campus.ts                 # Monash Clayton locations
├── prisma/
│   └── schema.prisma             # 19-model schema
├── supabase/
│   ├── migrations/               # SQL from Prisma + RLS policies
│   ├── functions/
│   │   ├── match/index.ts        # Matching algorithm Edge Function
│   │   ├── verify-qr/index.ts    # QR nonce validation
│   │   └── moderate/index.ts     # Content moderation
│   └── seed.sql                  # Monash campus, locations, starter items
├── public/
│   ├── sprites/                  # Avatar item PNGs (16x16 to 64x64)
│   ├── rooms/                    # Chat room backgrounds
│   ├── icons/                    # PWA icons
│   └── sounds/                   # Opt-in chimes
├── tailwind.config.ts            # Kind Vibe theme tokens
├── next.config.ts                # PWA headers, Supabase rewrites
├── package.json
├── tsconfig.json
└── .env.local                    # NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_KEY
```

## 12. Implementation Order

1. **Scaffold** — Next.js + Supabase + Prisma + Tailwind + PWA setup
2. **Auth** — Magic link login with .edu validation
3. **Onboarding** — Vibe Check (7 questions) + localStorage persistence
4. **Avatar** — Starter generation from archetype + basic customization
5. **Matching** — Vector encoding + Edge Function + waiting state UI
6. **Chat** — Conversation Cards with simultaneous reveal + free text
7. **Quest** — Quest creation + location selection + QR verification
8. **XP/Leveling** — Award XP on quest completion, level up
9. **Notifications** — Web Push setup + service worker
10. **Safety** — Reporting, blocking, SOS button
11. **Landing Page** — Marketing page with install prompt
12. **Polish** — Animations, sound, pixel art, responsive design
