# KindQuest - Technical Architecture Document

**Author:** Technical Architect / CTO
**Date:** 2026-03-20
**Status:** Ready for implementation
**Target:** Solo developer (johnathanchann) with Next.js/Prisma/Supabase experience

---

## Table of Contents

1. [Tech Stack Recommendation](#1-tech-stack-recommendation)
2. [Database Schema](#2-database-schema)
3. [API Architecture](#3-api-architecture)
4. [Matching Algorithm Design](#4-matching-algorithm-design)
5. [Real-Time Architecture](#5-real-time-architecture)
6. [Security & Privacy Architecture](#6-security--privacy-architecture)
7. [MVP Scope Cut](#7-mvp-scope-cut)
8. [Project Structure](#8-project-structure)

---

## 1. Tech Stack Recommendation

### Decision Framework

The founder is a solo developer. Every technology choice must optimize for **developer velocity first**, then scalability. A shipping product with "good enough" tech beats a perfect architecture that never launches.

### 1.1 Frontend Framework: **Expo (React Native)**

**Choice:** Expo SDK 52+ with Expo Router

**Why Expo over alternatives:**

| Alternative | Why Not |
|---|---|
| **React Native (bare)** | Expo wraps RN and handles 90% of native config. Bare RN means fighting Xcode/Gradle on day 1. Solo developer cannot afford that. |
| **Flutter** | Founder has zero Dart experience. Learning a new language + framework + ecosystem is a 2-month tax. React Native lets him reuse his React mental model directly. |
| **Next.js PWA** | PWAs cannot send reliable push notifications on iOS (WebKit limitations persist in 2026 for non-home-screen-added apps). QR scanning, camera access, background location, and haptic feedback are all second-class citizens. Students will not add a PWA to their home screen -- they expect an App Store install. |
| **Kotlin Multiplatform / SwiftUI** | Two native codebases or a niche cross-platform framework. Neither is viable for a solo developer shipping to both platforms. |

**Why Expo specifically:**

- **Expo Router** gives file-based routing (familiar from Next.js Pages Router).
- **EAS Build** handles iOS/Android builds in the cloud -- no local Xcode/Android Studio required.
- **Expo Go** for rapid dev testing on a physical device.
- **OTA Updates** via `expo-updates` -- push bug fixes without App Store review.
- Built-in modules for camera (`expo-camera` for QR scanning), location (`expo-location`), notifications (`expo-notifications`), haptics, secure storage.
- The "managed workflow" means the founder never touches native code for MVP.

**Key Expo packages for KindQuest:**

```
expo-camera          # QR code scanning
expo-location        # Geo-fencing
expo-notifications   # Push notifications
expo-secure-store    # Secure token/key storage
expo-haptics         # Tactile feedback for reveals
expo-av              # Optional ambient sound
expo-image           # Optimized image rendering for pixel art
expo-router          # File-based navigation
react-native-reanimated  # Smooth pixel-art animations
react-native-skia    # Shared pixel canvas (mini-game)
```

### 1.2 Backend: **Supabase**

**Choice:** Supabase (hosted) as the primary backend

**Why Supabase over alternatives:**

| Alternative | Why Not |
|---|---|
| **Firebase** | Firestore's NoSQL model is painful for relational data (matches reference users reference quests reference chat rooms). KindQuest's data is deeply relational. Postgres wins. Firebase Auth is good but Supabase Auth is equivalent. Firebase's pricing model (per-read) can spike unpredictably with real-time chat. |
| **Custom Node.js/Express** | The founder would need to build auth, real-time subscriptions, file storage, row-level security, and database management from scratch. That is 2-3 months of infrastructure work before a single feature ships. |
| **Serverless (AWS Lambda/Vercel Functions)** | Good for stateless APIs but real-time features (chat, card reveals) need persistent connections. You'd need to bolt on a separate WebSocket service (Ably, Pusher) anyway. Supabase Realtime is built in. |
| **Convex/Neon + separate services** | More modern but less mature ecosystems. Supabase has the most complete "backend-as-a-service" offering: DB + Auth + Realtime + Storage + Edge Functions in one dashboard. |

**Why Supabase specifically:**

- **Postgres underneath** -- the founder already knows Prisma + Supabase from Mindful Mates.
- **Supabase Realtime** -- Postgres changes broadcast to clients via WebSocket. One subscription = live chat, card reveals, quest status updates.
- **Supabase Auth** -- handles .edu email verification, magic links, session management.
- **Supabase Storage** -- avatar sprites, pixel art assets, with CDN.
- **Row Level Security (RLS)** -- enforces "users can only read their own matches" at the database level, not just the API level.
- **Edge Functions (Deno)** -- for matching algorithm, sentiment analysis, QR verification -- runs close to users.
- **Free tier** covers MVP easily (500MB database, 1GB storage, 50K monthly active users).
- **Prisma compatibility** -- Prisma connects directly to the Supabase Postgres instance.

**Architecture note:** Supabase Edge Functions handle the "smart" endpoints (matching, moderation, QR verification). Simple CRUD goes through the Supabase client SDK with RLS. This avoids building a custom API server while keeping complex logic server-side.

### 1.3 Database: **Supabase Postgres + Prisma ORM**

**Choice:** Postgres (via Supabase) with Prisma for schema management and migrations

- Prisma handles schema definition, migrations, and type-safe queries.
- Supabase provides the hosted Postgres instance with built-in connection pooling (PgBouncer).
- For real-time subscriptions, use the Supabase JS client (which listens to Postgres changes via logical replication).
- For complex queries (matching algorithm, analytics), use Prisma or raw SQL via Supabase Edge Functions.

**Why not PlanetScale?** PlanetScale is MySQL-based and lacks native real-time subscriptions. You'd need to add a separate real-time layer. Supabase gives you Postgres + Realtime in one.

### 1.4 Real-Time: **Supabase Realtime (primary) + Broadcast channels**

**Choice:** Supabase Realtime with Postgres Changes + Broadcast

Supabase Realtime operates in three modes. KindQuest uses two:

1. **Postgres Changes** -- listen to INSERT/UPDATE/DELETE on tables. Used for: new chat messages, quest status changes, match notifications.
2. **Broadcast** -- ephemeral pub/sub channels (no persistence). Used for: typing indicators, simultaneous card reveals, shared canvas strokes, "both arrived" signals.

**Why not Socket.io/Ably/Pusher?**
- Adding a separate real-time service means managing two connection pools, two auth systems, and two billing accounts. Supabase Realtime is already included and authenticated through the same Supabase client.
- Socket.io requires a persistent Node.js server (no serverless).
- Ably/Pusher add cost and complexity for a feature Supabase already provides.

**Scaling note:** If KindQuest outgrows Supabase Realtime (unlikely before 50K concurrent users), the migration path is to Ably or a custom WebSocket server. The abstraction layer in the codebase (see Project Structure) makes this swap straightforward.

### 1.5 Auth: **Supabase Auth**

**Choice:** Supabase Auth with email OTP (magic link)

- **.edu email verification:** Supabase Auth sends a magic link to `@student.monash.edu`. The email domain is validated server-side before the magic link is sent.
- **No password required.** Magic link = fewer support tickets, no password reset flow, no credential stuffing attacks.
- **Session management:** Supabase handles JWT refresh tokens, stored in `expo-secure-store` on device.
- **RLS integration:** Supabase Auth's `auth.uid()` is available in RLS policies, so database access control is automatic.

**Why not Clerk?** Clerk is excellent but adds a third-party dependency and cost. Supabase Auth is already included in the Supabase instance. For a solo developer, fewer moving parts wins.

### 1.6 Storage: **Supabase Storage**

**Choice:** Supabase Storage for all static assets

- **Avatar sprites:** Pre-rendered pixel art assets (base bodies, items, auras, color palettes) stored as PNGs/sprite sheets.
- **Chat assets:** If mini-game outputs (shared canvas drawings) need persistence, store them as small PNGs.
- **CDN-backed:** Supabase Storage serves files through a CDN. Avatar sprites load fast.

**Note on avatar rendering:** Avatars are NOT dynamically generated images. They are composed client-side by layering sprite sheet segments. The database stores the avatar configuration (which items, which colors), and the client renders it by compositing the relevant sprites. This means Storage only holds the master sprite sheets, not per-user avatar images.

### 1.7 Push Notifications: **Expo Notifications + Supabase Edge Functions**

**Choice:** Expo Push Notification service

- `expo-notifications` handles device token registration and push delivery to both APNs (iOS) and FCM (Android).
- Supabase Edge Functions trigger pushes by calling the Expo Push API when events occur (new match, quest reminder).
- Supabase's `pg_cron` extension schedules recurring checks (quest reminders 2 hours before).
- The 2-push-per-day cap is enforced in the Edge Function before sending.

### 1.8 QR Code: **expo-camera + custom generation**

**Choice:** Client-side QR generation + scanning

- QR codes are generated client-side using a library like `react-native-qrcode-skia` (renders to Skia canvas).
- The QR payload is a **signed, time-limited token** generated by a Supabase Edge Function when both users are near the quest location.
- Scanning uses `expo-camera` with barcode detection.
- Verification: the scanned token is sent to a Supabase Edge Function that validates the signature, checks expiry, confirms both user IDs match the quest, and confirms geo-proximity.

### 1.9 Geo-Location/Fencing: **expo-location + PostGIS**

**Choice:** Client-side location via Expo + server-side geo-queries via PostGIS

- `expo-location` provides foreground location access (no background tracking -- privacy first).
- **PostGIS** extension on Supabase Postgres enables spatial queries: "find users within 2km of campus center" and "is this user within 200m of the quest location?"
- Geo-fence check: when a user signs up or opens the app, their location is checked against the campus polygon. If outside, matching is paused.
- Quest verification: at meetup time, both users' locations are checked against the quest POI coordinates (within 200m tolerance).

### 1.10 Hosting/Deployment

| Component | Hosted On |
|---|---|
| Mobile app | Expo EAS Build -> App Store + Google Play |
| OTA updates | Expo EAS Update |
| Database + Auth + Storage + Realtime | Supabase (hosted cloud) |
| Edge Functions (matching, moderation, QR) | Supabase Edge Functions (Deno) |
| Landing page / marketing site | Vercel (Next.js -- founder's strength) |
| Monitoring | Sentry (Expo SDK integration) |
| Analytics | PostHog (self-hostable, privacy-friendly, no data selling) |

### 1.11 Stack Summary

```
CLIENT:          Expo (React Native) + Expo Router + React Native Reanimated + Skia
BACKEND:         Supabase (Postgres + Auth + Realtime + Storage + Edge Functions)
ORM:             Prisma (schema management + migrations + type-safe queries)
GEO:             PostGIS (Supabase Postgres extension)
PUSH:            Expo Notifications -> APNs/FCM
QR:              expo-camera (scan) + react-native-qrcode-skia (generate)
MONITORING:      Sentry + PostHog
LANDING PAGE:    Next.js on Vercel
```

---

## 2. Database Schema

### Design Principles

1. **Soft deletes** on user-facing data (accounts, messages) for GDPR compliance.
2. **Enums** for all status fields to prevent invalid states.
3. **Timestamps** on everything for audit trails.
4. **Indexes** on foreign keys and frequently queried columns.
5. **PostGIS** `geography` type for location data.
6. **UUID** primary keys (Supabase convention, avoids sequential ID enumeration).

### 2.1 Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  directUrl  = env("DIRECT_URL")
  extensions = [postgis, pgcrypto, pg_trgm]
}

// ──────────────────────────────────────────────
// ENUMS
// ──────────────────────────────────────────────

enum RechargeStyle {
  SILENCE_SOLITUDE
  NOISY_GROUP
  ONE_DEEP_CONVERSATION
}

enum EmpathyStyle {
  FIXER
  LISTENER
  DISTRACTOR
}

enum LateNightThought {
  EXISTENTIAL
  CREATIVE
  WORRY
  SLEEPER
}

enum WeekendStyle {
  EXPLORING
  COZY_DAY_IN
  DEPENDS
}

enum VibeAesthetic {
  RAIN_WINDOW
  CAMPFIRE_FRIENDS
  SUNRISE_ALONE
  NIGHT_MARKET
}

enum SocialNeed {
  STUDY_PARTNER
  DEEP_CONVERSATION
  GET_OUT
  LAUGHING
}

enum GenderPreference {
  SAME_GENDER
  NO_PREFERENCE
  RATHER_NOT_SAY
}

enum MatchType {
  MIRROR
  COMPLEMENT
}

enum MatchStatus {
  PENDING          // Match created, waiting for first interaction
  CARD_PHASE       // Actively exchanging cards
  CHAT_UNLOCKED    // 3+ cards done, free chat available
  QUEST_PROPOSED   // One user tapped "Ready for Quest"
  QUEST_SCHEDULED  // Both opted in, time selected
  QUEST_ACTIVE     // Quest in progress (meetup time)
  QUEST_COMPLETED  // QR verification done
  PARTY_ADDED      // Both added each other to Party
  PARTED_WAYS      // Gracefully ended
  EXPIRED          // Timed out (no activity)
  BLOCKED          // One user blocked the other
}

enum ResonanceLabel {
  STRONG
  WARM
  CURIOUS          // Used for complement matches
}

enum QuestType {
  STUDY
  TALK
  EXPLORE
  FUN
}

enum QuestStatus {
  PROPOSED         // Quest unlocked, awaiting scheduling
  SCHEDULED        // Both agreed on a time
  ACTIVE           // Within the quest time window
  COMPLETED        // QR verified
  NO_SHOW          // One person didn't show
  CANCELLED        // Mutually or system cancelled
  EXPIRED          // Scheduling window passed
}

enum CardStatus {
  DEALT            // Card shown to users
  ONE_ANSWERED     // One user submitted answer
  BOTH_ANSWERED    // Both submitted, ready for reveal
  REVEALED         // Both answers visible to both users
}

enum ReportCategory {
  UNCOMFORTABLE
  NO_SHOW
  INAPPROPRIATE_LANGUAGE
  WORRIED_ABOUT_PERSON
  OTHER
}

enum ReportStatus {
  PENDING
  REVIEWING
  RESOLVED
  DISMISSED
}

enum NotificationType {
  NEW_MATCH
  CARD_ANSWERED
  QUEST_UNLOCKED
  QUEST_REMINDER
  QUEST_STARTING
  QUEST_CHECKIN
  QUEST_COMPLETE
  MATCH_EXPIRING
  WELCOME_BACK
  WEEKLY_REFLECTION
  MENTOR_WELCOME
}

enum NotificationChannel {
  PUSH
  IN_APP
  BOTH
}

enum ItemCategory {
  ENVIRONMENT_AURA
  HEAD_ITEM
  COLOR_PALETTE
  BODY_ACCESSORY
  BADGE
  FOOTWEAR
  CAPE_CLOAK
  SPECIAL
}

enum ItemRarity {
  STARTER          // Given during onboarding
  COMMON           // Single quest completion
  RARE             // Multi-quest or time-based achievements
  LEGENDARY        // Mentor, long-term engagement
}

// ──────────────────────────────────────────────
// CORE MODELS
// ──────────────────────────────────────────────

model User {
  id                  String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  supabaseAuthId      String    @unique @map("supabase_auth_id")
  emailHash           String    @unique @map("email_hash") // SHA-256 of .edu email
  firstName           String?   @map("first_name") // Encrypted, revealed only after quest
  generatedTitle      String    @map("generated_title") // "Wanderer", "Seeker", etc.
  university          String    @default("monash_clayton")

  // Vibe Check answers (encrypted at rest via Supabase column encryption)
  rechargeStyle       RechargeStyle?    @map("recharge_style")
  empathyStyle        EmpathyStyle?     @map("empathy_style")
  lateNightThought    LateNightThought? @map("late_night_thought")
  weekendStyle        WeekendStyle?     @map("weekend_style")
  vibeAesthetic       VibeAesthetic?    @map("vibe_aesthetic")
  socialNeed          SocialNeed?       @map("social_need")
  // Q6 loneliness score: ephemeral, stored only in current session
  // NOT persisted in this table -- see SessionLonelinessScore

  // Comfort preferences
  genderIdentity      String?   @map("gender_identity") // Free text, encrypted
  genderPreference    GenderPreference @default(NO_PREFERENCE) @map("gender_preference")
  avoidBars           Boolean   @default(false) @map("avoid_bars")
  avoidOffCampus      Boolean   @default(false) @map("avoid_off_campus")
  avoidEvening        Boolean   @default(false) @map("avoid_evening")

  // Avatar configuration
  avatarSkinTone      Int       @default(0) @map("avatar_skin_tone")
  avatarHairStyle     Int       @default(0) @map("avatar_hair_style")
  avatarAura          String?   @map("avatar_aura")       // Item ID of equipped aura
  avatarHeadItem      String?   @map("avatar_head_item")  // Item ID of equipped head item
  avatarPalette       String?   @map("avatar_palette")    // Item ID of equipped palette
  avatarBody          String?   @map("avatar_body")       // Item ID of equipped body accessory
  avatarFootwear      String?   @map("avatar_footwear")   // Item ID of equipped footwear
  avatarCape          String?   @map("avatar_cape")       // Item ID of equipped cape

  // Progression
  xp                  Int       @default(0)
  level               Int       @default(1)
  questsCompleted     Int       @default(0) @map("quests_completed")
  noShowCount         Int       @default(0) @map("no_show_count")
  chapterProgress     Int       @default(0) @map("chapter_progress") // Quests in current chapter (0-3)
  chaptersCompleted   Int       @default(0) @map("chapters_completed")

  // Mentor
  isMentor            Boolean   @default(false) @map("is_mentor")
  mentorOptIn         Boolean   @default(false) @map("mentor_opt_in")
  activeMenteeCount   Int       @default(0) @map("active_mentee_count")

  // Status
  onboardingComplete  Boolean   @default(false) @map("onboarding_complete")
  isActive            Boolean   @default(true) @map("is_active")
  isSuspended         Boolean   @default(false) @map("is_suspended")
  suspendedUntil      DateTime? @map("suspended_until")
  lastActiveAt        DateTime? @map("last_active_at")
  questCooldownUntil  DateTime? @map("quest_cooldown_until") // No-show penalty cooldown
  deletedAt           DateTime? @map("deleted_at") // Soft delete

  // Device
  expoPushToken       String?   @map("expo_push_token")
  deviceFingerprint   String?   @map("device_fingerprint")

  createdAt           DateTime  @default(now()) @map("created_at")
  updatedAt           DateTime  @updatedAt @map("updated_at")

  // Relations
  matchesAsUser1      Match[]          @relation("MatchUser1")
  matchesAsUser2      Match[]          @relation("MatchUser2")
  cardAnswers         CardAnswer[]
  sentMessages        ChatMessage[]
  questParticipations QuestParticipant[]
  partyMemberships1   Party[]          @relation("PartyUser1")
  partyMemberships2   Party[]          @relation("PartyUser2")
  ownedItems          UserItem[]
  reportsFiled        Report[]         @relation("Reporter")
  reportsReceived     Report[]         @relation("Reported")
  notifications       Notification[]
  blocksInitiated     Block[]          @relation("Blocker")
  blocksReceived      Block[]          @relation("Blocked")
  mentorOf            MentorAssignment[] @relation("Mentor")
  menteeOf            MentorAssignment[] @relation("Mentee")
  sessions            SessionLonelinessScore[]
  pushLog             PushLog[]

  @@map("users")
}

model SessionLonelinessScore {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  score     Float    // 0.0 (lonely) to 1.0 (content)
  createdAt DateTime @default(now()) @map("created_at")
  expiresAt DateTime @map("expires_at") // Auto-delete after 24 hours

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt])
  @@map("session_loneliness_scores")
}

// ──────────────────────────────────────────────
// MATCHING
// ──────────────────────────────────────────────

model Match {
  id              String        @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  user1Id         String        @map("user1_id") @db.Uuid
  user2Id         String        @map("user2_id") @db.Uuid
  matchType       MatchType     @map("match_type")
  resonanceLabel  ResonanceLabel @map("resonance_label")
  resonanceScore  Float         @map("resonance_score") // Internal numeric score (0-1), never shown to users
  status          MatchStatus   @default(PENDING)
  cardsCompleted  Int           @default(0) @map("cards_completed")
  questReady1     Boolean       @default(false) @map("quest_ready_1") // User1 tapped "Ready for Quest"
  questReady2     Boolean       @default(false) @map("quest_ready_2") // User2 tapped "Ready for Quest"

  // Room theming (derived from combined vibes)
  roomTheme       String?       @map("room_theme") // JSON string of combined aesthetic

  expiresAt       DateTime      @map("expires_at") // Auto-expire if no activity
  createdAt       DateTime      @default(now()) @map("created_at")
  updatedAt       DateTime      @updatedAt @map("updated_at")

  user1           User          @relation("MatchUser1", fields: [user1Id], references: [id])
  user2           User          @relation("MatchUser2", fields: [user2Id], references: [id])
  chatRoom        ChatRoom?
  cards           ConversationCard[]
  quest           Quest?

  @@unique([user1Id, user2Id])
  @@index([user1Id, status])
  @@index([user2Id, status])
  @@index([status, expiresAt])
  @@map("matches")
}

// ──────────────────────────────────────────────
// CHAT
// ──────────────────────────────────────────────

model ChatRoom {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  matchId   String   @unique @map("match_id") @db.Uuid
  isActive  Boolean  @default(true) @map("is_active")
  createdAt DateTime @default(now()) @map("created_at")

  match    Match         @relation(fields: [matchId], references: [id], onDelete: Cascade)
  messages ChatMessage[]

  @@map("chat_rooms")
}

model ChatMessage {
  id          String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  chatRoomId  String   @map("chat_room_id") @db.Uuid
  senderId    String   @map("sender_id") @db.Uuid
  content     String   // Encrypted content (E2E)
  nonce       String?  // Encryption nonce for E2E
  isSystem    Boolean  @default(false) @map("is_system") // System messages (quest prompts, etc.)
  isDeleted   Boolean  @default(false) @map("is_deleted")
  createdAt   DateTime @default(now()) @map("created_at")

  chatRoom ChatRoom @relation(fields: [chatRoomId], references: [id], onDelete: Cascade)
  sender   User     @relation(fields: [senderId], references: [id])

  @@index([chatRoomId, createdAt])
  @@map("chat_messages")
}

model ConversationCard {
  id        String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  matchId   String     @map("match_id") @db.Uuid
  prompt    String     // The card question text
  orderNum  Int        @map("order_num") // 1-5 (or more if deck is pulled again)
  status    CardStatus @default(DEALT)
  createdAt DateTime   @default(now()) @map("created_at")
  revealedAt DateTime? @map("revealed_at")

  match   Match        @relation(fields: [matchId], references: [id], onDelete: Cascade)
  answers CardAnswer[]

  @@unique([matchId, orderNum])
  @@index([matchId, status])
  @@map("conversation_cards")
}

model CardAnswer {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  cardId    String   @map("card_id") @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  answer    String   // Encrypted
  createdAt DateTime @default(now()) @map("created_at")

  card ConversationCard @relation(fields: [cardId], references: [id], onDelete: Cascade)
  user User             @relation(fields: [userId], references: [id])

  @@unique([cardId, userId]) // One answer per user per card
  @@map("card_answers")
}

// ──────────────────────────────────────────────
// QUESTS
// ──────────────────────────────────────────────

model QuestLocation {
  id              String  @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  name            String  // "Matheson Library Level 2"
  description     String? // "A quiet study floor with group tables"
  campus          String  @default("monash_clayton")
  latitude        Float
  longitude       Float
  questTypes      QuestType[] @map("quest_types") // Which quest types this location supports
  isIndoor        Boolean @default(true) @map("is_indoor")
  hasElevator     Boolean @default(false) @map("has_elevator")
  servesAlcohol   Boolean @default(false) @map("serves_alcohol")
  isEvening       Boolean @default(false) @map("is_evening") // Evening-only venue
  isActive        Boolean @default(true) @map("is_active")
  createdAt       DateTime @default(now()) @map("created_at")

  quests Quest[]

  @@index([campus, questTypes])
  @@map("quest_locations")
}

model Quest {
  id              String      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  matchId         String      @unique @map("match_id") @db.Uuid
  locationId      String      @map("location_id") @db.Uuid
  questType       QuestType   @map("quest_type")
  status          QuestStatus @default(PROPOSED)
  title           String      // "Study Quest: The Scholar's Challenge"
  description     String      // The micro-challenge description
  rewardItemId    String?     @map("reward_item_id") @db.Uuid // Which item is earned

  // Scheduling
  proposedSlots   Json?       @map("proposed_slots") // Array of 3 DateTime options
  scheduledAt     DateTime?   @map("scheduled_at")
  slot1User1      Boolean?    @map("slot1_user1") // Time slot selections
  slot1User2      Boolean?    @map("slot1_user2")
  slot2User1      Boolean?    @map("slot2_user1")
  slot2User2      Boolean?    @map("slot2_user2")
  slot3User1      Boolean?    @map("slot3_user1")
  slot3User2      Boolean?    @map("slot3_user2")

  // Verification
  qrToken1        String?     @map("qr_token_1") // Signed token for user1
  qrToken2        String?     @map("qr_token_2") // Signed token for user2
  qrTokenExpiry   DateTime?   @map("qr_token_expiry")
  user1Verified   Boolean     @default(false) @map("user1_verified")
  user2Verified   Boolean     @default(false) @map("user2_verified")
  user1CheckIn    String?     @map("user1_check_in") // thumbs_up / thumbs_down / sos
  user2CheckIn    String?     @map("user2_check_in")

  completedAt     DateTime?   @map("completed_at")
  xpAwarded       Int         @default(150) @map("xp_awarded")
  createdAt       DateTime    @default(now()) @map("created_at")
  updatedAt       DateTime    @updatedAt @map("updated_at")

  match           Match       @relation(fields: [matchId], references: [id], onDelete: Cascade)
  location        QuestLocation @relation(fields: [locationId], references: [id])
  rewardItem      AvatarItem? @relation(fields: [rewardItemId], references: [id])
  participants    QuestParticipant[]

  @@index([status, scheduledAt])
  @@map("quests")
}

model QuestParticipant {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  questId   String   @map("quest_id") @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  arrived   Boolean  @default(false)
  arrivedAt DateTime? @map("arrived_at")
  noShow    Boolean  @default(false) @map("no_show")

  quest Quest @relation(fields: [questId], references: [id], onDelete: Cascade)
  user  User  @relation(fields: [userId], references: [id])

  @@unique([questId, userId])
  @@map("quest_participants")
}

// ──────────────────────────────────────────────
// PARTY (FRIENDS)
// ──────────────────────────────────────────────

model Party {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  user1Id   String   @map("user1_id") @db.Uuid
  user2Id   String   @map("user2_id") @db.Uuid
  createdAt DateTime @default(now()) @map("created_at")

  user1 User @relation("PartyUser1", fields: [user1Id], references: [id])
  user2 User @relation("PartyUser2", fields: [user2Id], references: [id])

  @@unique([user1Id, user2Id])
  @@map("parties")
}

// ──────────────────────────────────────────────
// AVATAR ITEMS
// ──────────────────────────────────────────────

model AvatarItem {
  id          String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  name        String       // "Coffee Badge"
  description String       // "Complete a Talk Quest at a cafe"
  category    ItemCategory
  rarity      ItemRarity
  spriteKey   String       @map("sprite_key") // Key to sprite sheet segment
  earnMethod  String       @map("earn_method") // Human-readable earn description
  isActive    Boolean      @default(true) @map("is_active")

  owners      UserItem[]
  quests      Quest[]      // Quests that award this item

  @@map("avatar_items")
}

model UserItem {
  id         String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId     String   @map("user_id") @db.Uuid
  itemId     String   @map("item_id") @db.Uuid
  isEquipped Boolean  @default(false) @map("is_equipped")
  earnedAt   DateTime @default(now()) @map("earned_at")
  earnedFrom String?  @map("earned_from") // Quest ID or achievement that granted it

  user User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  item AvatarItem @relation(fields: [itemId], references: [id])

  @@unique([userId, itemId])
  @@index([userId, isEquipped])
  @@map("user_items")
}

// ──────────────────────────────────────────────
// MODERATION
// ──────────────────────────────────────────────

model Report {
  id           String         @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  reporterId   String         @map("reporter_id") @db.Uuid
  reportedId   String         @map("reported_id") @db.Uuid
  matchId      String?        @map("match_id") @db.Uuid
  category     ReportCategory
  description  String?
  status       ReportStatus   @default(PENDING)
  resolvedAt   DateTime?      @map("resolved_at")
  resolvedBy   String?        @map("resolved_by")
  resolution   String?        // What action was taken
  createdAt    DateTime       @default(now()) @map("created_at")

  reporter User @relation("Reporter", fields: [reporterId], references: [id])
  reported User @relation("Reported", fields: [reportedId], references: [id])

  @@index([status, createdAt])
  @@index([reportedId])
  @@map("reports")
}

model Block {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  blockerId String   @map("blocker_id") @db.Uuid
  blockedId String   @map("blocked_id") @db.Uuid
  createdAt DateTime @default(now()) @map("created_at")

  blocker User @relation("Blocker", fields: [blockerId], references: [id])
  blocked User @relation("Blocked", fields: [blockedId], references: [id])

  @@unique([blockerId, blockedId])
  @@map("blocks")
}

// ──────────────────────────────────────────────
// NOTIFICATIONS
// ──────────────────────────────────────────────

model Notification {
  id        String             @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId    String             @map("user_id") @db.Uuid
  type      NotificationType
  channel   NotificationChannel
  title     String
  body      String
  data      Json?              // Additional payload (matchId, questId, etc.)
  read      Boolean            @default(false)
  sentAt    DateTime?          @map("sent_at")
  createdAt DateTime           @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, read, createdAt])
  @@map("notifications")
}

model PushLog {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  sentAt    DateTime @default(now()) @map("sent_at")
  type      NotificationType

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, sentAt])
  @@map("push_logs")
}

// ──────────────────────────────────────────────
// MENTOR SYSTEM
// ──────────────────────────────────────────────

model MentorAssignment {
  id        String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  mentorId  String    @map("mentor_id") @db.Uuid
  menteeId  String    @map("mentee_id") @db.Uuid
  isActive  Boolean   @default(true) @map("is_active")
  startedAt DateTime  @default(now()) @map("started_at")
  endedAt   DateTime? @map("ended_at")

  mentor User @relation("Mentor", fields: [mentorId], references: [id])
  mentee User @relation("Mentee", fields: [menteeId], references: [id])

  @@unique([mentorId, menteeId])
  @@map("mentor_assignments")
}

// ──────────────────────────────────────────────
// CONVERSATION CARD TEMPLATES
// ──────────────────────────────────────────────

model CardTemplate {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  prompt    String
  category  String   // "deep", "light", "creative", "hypothetical"
  isGroup   Boolean  @default(false) @map("is_group") // For group quest cards
  isActive  Boolean  @default(true) @map("is_active")
  createdAt DateTime @default(now()) @map("created_at")

  @@map("card_templates")
}
```

### 2.2 Key Schema Decisions

**Loneliness score is ephemeral.** The `SessionLonelinessScore` table has an `expiresAt` column. A Supabase cron job purges expired rows every hour. This score is re-asked each session (per spec) and never accumulates into a history that could be weaponized.

**Avatar config is stored as slot references, not as an image.** The User model has individual slot fields (`avatarAura`, `avatarHeadItem`, etc.) that reference `AvatarItem` IDs. Client-side rendering composites the sprite layers. This is far more storage-efficient than generating and storing per-user avatar images.

**Matches enforce user1Id < user2Id ordering** at the application layer to prevent duplicate inverse matches. The `@@unique([user1Id, user2Id])` constraint enforces this.

**Chat messages store encrypted content.** The `content` field holds the ciphertext. The `nonce` field holds the encryption nonce. Decryption happens client-side. The server never sees plaintext.

**Quest scheduling uses boolean slot selection.** Instead of a complex scheduling model, each quest has 3 proposed time slots and 6 boolean fields (2 users x 3 slots). When any slot has both booleans true, the quest auto-confirms. Simple, debuggable, no race conditions.

---

## 3. API Architecture

### Design Principles

1. **Supabase client SDK** for simple CRUD (reads protected by RLS, writes validated by RLS + database constraints).
2. **Supabase Edge Functions** for business logic (matching algorithm, QR verification, notification dispatch, moderation triggers).
3. **RESTful naming** for Edge Functions, invoked via `supabase.functions.invoke()`.
4. **All Edge Functions validate the JWT** from the Supabase Auth session.

### 3.1 Auth Flow

```
POST /functions/v1/auth/validate-email
  Body: { email: string }
  Logic:
    - Validate email ends with @student.monash.edu
    - Check no existing account with SHA-256(email)
    - Call supabase.auth.signInWithOtp({ email })
    - Returns: { success: true, message: "Check your email" }

POST /functions/v1/auth/verify-otp
  Body: { email: string, token: string }
  Logic:
    - Verify OTP via Supabase Auth
    - Create User record if first login (emailHash = SHA-256(email))
    - Returns: { session, isNewUser: boolean }

POST /functions/v1/auth/delete-account
  Auth: Required
  Logic:
    - Soft-delete User record (set deletedAt)
    - Purge chat messages from all matches
    - Revoke all sessions
    - Schedule hard delete after 48 hours (cron job)
    - Returns: { success: true }
```

### 3.2 Onboarding

```
POST /functions/v1/onboarding/submit-vibe-check
  Auth: Required
  Body: {
    rechargeStyle: RechargeStyle,
    empathyStyle: EmpathyStyle,
    lateNightThought: LateNightThought,
    weekendStyle: WeekendStyle,
    vibeAesthetic: VibeAesthetic,
    lonelinessScore: number,        // 0.0 - 1.0
    socialNeed: SocialNeed,
    firstName: string,              // Encrypted before storage
    genderIdentity?: string,
    genderPreference?: GenderPreference,
    avoidBars?: boolean,
    avoidOffCampus?: boolean,
    avoidEvening?: boolean,
    avatarSkinTone: number,
    avatarHairStyle: number
  }
  Logic:
    - Update User with vibe check answers
    - Store lonelinessScore in SessionLonelinessScore (24h TTL)
    - Generate starter avatar items based on answers:
      * Q1 -> environment aura
      * Q3 -> head item
      * Q5 -> color palette
    - Create UserItem records for the 3 starter items
    - Generate title from archetype logic
    - Set onboardingComplete = true
    - Award 50 XP
    - Trigger matching (async)
    - Returns: {
        generatedTitle: string,
        starterItems: AvatarItem[],
        avatarConfig: { aura, headItem, palette }
      }
```

### 3.3 Matching

```
POST /functions/v1/matching/find-match
  Auth: Required
  Logic:
    - Called automatically after onboarding and after match expiry/part-ways
    - Also callable manually (with cooldown check)
    - See Section 4 for full algorithm
    - Returns: {
        matchId: string,
        companion: {
          generatedTitle: string,
          avatarConfig: object,
          resonanceLabel: ResonanceLabel,
          vibeLabel: string,        // "Deep Thinker", "Adventure Seeker", etc.
          energyLabel: string       // "Calm", "Energetic", "Balanced"
        },
        roomTheme: string
      }

POST /functions/v1/matching/pass-the-torch
  Auth: Required
  Body: { matchId: string }
  Logic:
    - Set match status to PARTED_WAYS
    - Send kind system message to other user
    - Set 24h cooldown before next match
    - Returns: { success: true, nextMatchAvailableAt: DateTime }
```

### 3.4 Chat Operations

```
-- These use Supabase client SDK + RLS, not Edge Functions --

READ: Chat messages (via Supabase Realtime subscription)
  supabase.channel('chat:${chatRoomId}')
    .on('postgres_changes', { event: 'INSERT', table: 'chat_messages', filter: `chat_room_id=eq.${chatRoomId}` })
    .subscribe()

WRITE: Send message
  supabase.from('chat_messages').insert({
    chat_room_id: chatRoomId,
    sender_id: userId,
    content: encryptedContent,     // Encrypted client-side
    nonce: encryptionNonce
  })
  RLS: User must be user1 or user2 of the match that owns this chat room

-- Edge Functions for complex chat operations --

POST /functions/v1/chat/submit-card-answer
  Auth: Required
  Body: { cardId: string, answer: string }
  Logic:
    - Validate card belongs to user's active match
    - Validate user hasn't already answered this card
    - Store encrypted answer
    - Check if both users have answered:
      * If yes: set card status to BOTH_ANSWERED
      * Broadcast "reveal_ready" event to the match channel
    - If this is card #3+: check if free chat should unlock
    - Returns: { status: CardStatus, canReveal: boolean }

POST /functions/v1/chat/reveal-card
  Auth: Required
  Body: { cardId: string }
  Logic:
    - Validate both answers exist
    - Set card status to REVEALED
    - Decrypt and return both answers (or signal client to display)
    - Update match.cardsCompleted
    - If cardsCompleted >= 3: unlock free chat, show "Ready for Quest" button
    - Returns: { answers: [{ userId, answer }], chatUnlocked: boolean, questButtonVisible: boolean }

-- Typing indicator via Broadcast (ephemeral, no DB) --
  supabase.channel('match:${matchId}')
    .send({ type: 'broadcast', event: 'typing', payload: { userId } })
```

### 3.5 Quest Operations

```
POST /functions/v1/quest/ready-for-quest
  Auth: Required
  Body: { matchId: string }
  Logic:
    - Set questReady flag for this user on the match
    - If both ready: create Quest record with location + type based on users' Q7 answers
    - If only one ready: schedule 12h reminder nudge for the other user
    - Returns: { questCreated: boolean, quest?: Quest }

POST /functions/v1/quest/select-time-slot
  Auth: Required
  Body: { questId: string, slotIndex: 1 | 2 | 3 }
  Logic:
    - Record user's slot selection
    - Check if both users selected the same slot
    - If match: set scheduledAt, update status to SCHEDULED
    - Schedule push notifications (2h before, at time)
    - Returns: { scheduled: boolean, scheduledAt?: DateTime }

POST /functions/v1/quest/generate-qr
  Auth: Required
  Body: { questId: string }
  Logic:
    - Verify quest is SCHEDULED and within 30 minutes of scheduledAt
    - Verify user's location is within 200m of quest location (via PostGIS)
    - Generate signed JWT token with { questId, userId, exp: now + 15min }
    - Store in quest.qrToken1 or qrToken2
    - Returns: { qrPayload: string }

POST /functions/v1/quest/verify-qr
  Auth: Required
  Body: { questId: string, scannedToken: string }
  Logic:
    - Verify JWT signature and expiry
    - Extract scannedUserId from token
    - Confirm scannedUserId is the OTHER participant
    - Mark this user as verified (user1Verified or user2Verified)
    - If both verified:
      * Set quest status to COMPLETED
      * Award XP to both users (150 each)
      * Create UserItem records for quest reward
      * Reveal real first names
      * Update user levels if XP threshold crossed
      * Update chapter progress
    - Returns: {
        questComplete: boolean,
        xpEarned: number,
        newLevel?: number,
        rewardItem?: AvatarItem,
        revealedName?: string         // Other user's real first name
      }

POST /functions/v1/quest/check-in
  Auth: Required
  Body: { questId: string, response: "thumbs_up" | "thumbs_down" | "sos" }
  Logic:
    - Record check-in response
    - If "sos": immediately alert moderation / campus security with quest location
    - If "thumbs_down": flag for follow-up, offer early exit
    - Returns: { received: true }

POST /functions/v1/quest/exit-quest
  Auth: Required
  Body: { questId: string }
  Logic:
    - End quest cleanly for this user
    - Send system message to other user
    - Partial XP if applicable
    - Returns: { success: true }
```

### 3.6 Party Operations

```
POST /functions/v1/party/add-to-party
  Auth: Required
  Body: { matchId: string }
  Logic:
    - Validate quest was completed for this match
    - Create Party record (if other user also added, it's mutual)
    - Award 75 XP to both users
    - Keep chat room permanently active
    - Returns: { partyId: string, mutual: boolean }

POST /functions/v1/party/remove-from-party
  Auth: Required
  Body: { partyId: string }
  Logic:
    - Remove Party record
    - Archive chat room (messages retained for 30 days, then purged)
    - Returns: { success: true }

GET /functions/v1/party/list
  Auth: Required
  Logic:
    - Return all Party members with avatar configs and last active date
    - Returns: { members: PartyMember[] }

POST /functions/v1/party/create-group-quest
  Auth: Required (Level 5+)
  Body: { partyMemberIds: string[], questType: QuestType }
  Logic:
    - Validate user is Level 5+
    - Validate all members are in user's Party
    - Create group quest (uses same Quest model with multiple QuestParticipants)
    - Returns: { questId: string }
```

### 3.7 Moderation

```
POST /functions/v1/moderation/report
  Auth: Required
  Body: {
    reportedUserId: string,
    matchId?: string,
    category: ReportCategory,
    description?: string
  }
  Logic:
    - Create Report record
    - If category is WORRIED_ABOUT_PERSON: set priority flag, alert moderator immediately
    - If reportedUser has 3+ reports: auto-flag for urgent review
    - Returns: { reportId: string }

POST /functions/v1/moderation/block
  Auth: Required
  Body: { blockedUserId: string, matchId?: string }
  Logic:
    - Create Block record
    - If active match exists: set match status to BLOCKED (appears as EXPIRED to blocked user)
    - Permanently exclude from future matching
    - Returns: { success: true }

-- Internal moderation functions (not user-facing) --

POST /functions/v1/moderation/analyze-sentiment (called by message insert trigger)
  Logic:
    - Run lightweight sentiment analysis on message content
    - If negative/hostile: increment warning counter
    - If threshold exceeded: flag conversation for review
    - If critical keywords detected: immediate alert
```

### 3.8 Notification Triggers

```
POST /functions/v1/notifications/send
  Internal only (called by other Edge Functions)
  Body: { userId, type, title, body, data, channel }
  Logic:
    - Create Notification record
    - If channel includes PUSH:
      * Check PushLog: has user received 2+ pushes today?
      * If yes: downgrade to IN_APP only
      * If no: send via Expo Push API, log to PushLog
    - Returns: { sent: boolean, channel: NotificationChannel }

-- Cron-triggered functions (via pg_cron) --

/functions/v1/cron/quest-reminders
  Schedule: Every 15 minutes
  Logic:
    - Find quests where scheduledAt is 2 hours from now
    - Send push reminder to both participants

/functions/v1/cron/match-expiry
  Schedule: Every hour
  Logic:
    - Find matches where status is PENDING/CARD_PHASE and expiresAt < now
    - Set status to EXPIRED
    - Send kind "match expired" notification

/functions/v1/cron/cleanup-loneliness-scores
  Schedule: Every hour
  Logic:
    - DELETE FROM session_loneliness_scores WHERE expires_at < now()

/functions/v1/cron/hard-delete-accounts
  Schedule: Daily at 3AM
  Logic:
    - Find users where deletedAt < now - 48 hours
    - Hard delete all related data
    - Purge from Supabase Auth
```

---

## 4. Matching Algorithm Design

### 4.1 Overview

The matching algorithm runs as a Supabase Edge Function. It is triggered:
1. After a user completes onboarding
2. After a match expires or the user passes the torch (after cooldown)
3. By a cron job that checks for unmatched users every 30 minutes

### 4.2 Encoding Quiz Answers into a Vector

Each of the 7 quiz answers maps to a numeric dimension. The combined vector enables distance-based matching.

```typescript
// supabase/functions/matching/encode.ts

interface VibeVector {
  introExtro: number;      // Q1: -1 (introvert) to +1 (extrovert)
  empathyAxis: number;     // Q2: -1 (fixer) to 0 (listener) to +1 (distractor)
  thoughtType: number;     // Q3: encoded as 2D but collapsed to 1D for simplicity
  socialEnergy: number;    // Q4: -1 (low energy) to +1 (high energy)
  aestheticWarmth: number; // Q5: -1 (cool/solitary) to +1 (warm/social)
  currentNeed: number;     // Q7: categorical -> nearest numeric
  // Q6 (loneliness) is NOT part of the match vector -- it's used for safety routing only
}

function encodeVibeCheck(user: UserVibeAnswers): VibeVector {
  return {
    // Q1: Recharge style
    introExtro: {
      SILENCE_SOLITUDE: -1.0,
      ONE_DEEP_CONVERSATION: 0.0,
      NOISY_GROUP: 1.0,
    }[user.rechargeStyle],

    // Q2: Empathy style
    empathyAxis: {
      LISTENER: -0.5,      // Calm, receptive
      FIXER: 0.0,          // Active, solution-oriented
      DISTRACTOR: 0.5,     // Light, deflective
    }[user.empathyStyle],

    // Q3: Late night thoughts
    thoughtType: {
      EXISTENTIAL: -1.0,   // Deep, abstract
      CREATIVE: -0.3,      // Deep but applied
      WORRY: 0.3,          // Practical, anxious
      SLEEPER: 1.0,        // Grounded, unbothered
    }[user.lateNightThought],

    // Q4: Weekend style
    socialEnergy: {
      COZY_DAY_IN: -1.0,
      DEPENDS: 0.0,
      EXPLORING: 1.0,
    }[user.weekendStyle],

    // Q5: Vibe aesthetic
    aestheticWarmth: {
      RAIN_WINDOW: -1.0,       // Solitary, introspective
      SUNRISE_ALONE: -0.3,     // Solitary but hopeful
      CAMPFIRE_FRIENDS: 0.5,   // Warm, social, intimate
      NIGHT_MARKET: 1.0,       // Energetic, social, stimulating
    }[user.vibeAesthetic],

    // Q7: Social need (categorical, but encoded for distance)
    currentNeed: {
      DEEP_CONVERSATION: -1.0,
      STUDY_PARTNER: -0.3,
      LAUGHING: 0.5,
      GET_OUT: 1.0,
    }[user.socialNeed],
  };
}
```

### 4.3 Matching Algorithm Pseudocode

```typescript
// supabase/functions/matching/algorithm.ts

interface MatchCandidate {
  userId: string;
  vector: VibeVector;
  lonelinessScore: number | null;  // From current session, may be null
  empathyStyle: EmpathyStyle;
  genderIdentity: string | null;
  genderPreference: GenderPreference;
  avoidBars: boolean;
  avoidEvening: boolean;
}

interface MatchResult {
  matchedUserId: string;
  matchType: MatchType;           // MIRROR or COMPLEMENT
  resonanceScore: number;         // 0-1 internal score
  resonanceLabel: ResonanceLabel; // STRONG, WARM, or CURIOUS
}

async function findMatch(seekerId: string): Promise<MatchResult | null> {

  // ─── STEP 1: Build candidate pool ───

  const seeker = await getMatchCandidate(seekerId);

  let candidates = await db.query(`
    SELECT u.* FROM users u
    WHERE u.id != $1
      AND u.onboarding_complete = true
      AND u.is_active = true
      AND u.is_suspended = false
      AND u.deleted_at IS NULL
      -- Not already matched with seeker (active match)
      AND u.id NOT IN (
        SELECT CASE WHEN user1_id = $1 THEN user2_id ELSE user1_id END
        FROM matches
        WHERE (user1_id = $1 OR user2_id = $1)
          AND status NOT IN ('EXPIRED', 'PARTED_WAYS')
      )
      -- Not blocked by or blocking seeker
      AND u.id NOT IN (
        SELECT blocked_id FROM blocks WHERE blocker_id = $1
        UNION
        SELECT blocker_id FROM blocks WHERE blocked_id = $1
      )
      -- Within geo-fence (same campus)
      AND u.university = $2
      -- Not currently in an active match with someone else
      AND u.id NOT IN (
        SELECT CASE WHEN user1_id = u.id THEN user1_id ELSE user2_id END
        FROM matches
        WHERE (user1_id = u.id OR user2_id = u.id)
          AND status IN ('PENDING', 'CARD_PHASE', 'CHAT_UNLOCKED',
                         'QUEST_PROPOSED', 'QUEST_SCHEDULED', 'QUEST_ACTIVE')
      )
  `, [seekerId, seeker.university]);

  // ─── STEP 2: Apply comfort preference filters ───

  candidates = candidates.filter(candidate => {
    // Gender preference matching (bidirectional)
    if (seeker.genderPreference === 'SAME_GENDER') {
      if (candidate.genderIdentity !== seeker.genderIdentity) return false;
    }
    if (candidate.genderPreference === 'SAME_GENDER') {
      if (seeker.genderIdentity !== candidate.genderIdentity) return false;
    }
    return true;
  });

  // ─── STEP 3: Small pool handling ───

  if (candidates.length === 0) {
    // No one available -- return null, schedule retry in 30 minutes
    return null;
  }

  // ─── STEP 4: Score all candidates ───

  const scored = candidates.map(candidate => {
    const candidateVector = encodeVibeCheck(candidate);

    // Euclidean distance between vibe vectors (normalized to 0-1)
    const mirrorDistance = euclideanDistance(seeker.vector, candidateVector);
    const mirrorScore = 1 - mirrorDistance; // Higher = more similar

    // Complement score: high where vectors are deliberately opposite
    // We invert the introExtro and socialEnergy axes for complement scoring
    const complementVector = {
      ...candidateVector,
      introExtro: -candidateVector.introExtro,
      socialEnergy: -candidateVector.socialEnergy,
    };
    const complementDistance = euclideanDistance(seeker.vector, complementVector);
    const complementScore = 1 - complementDistance;

    return {
      userId: candidate.userId,
      mirrorScore,
      complementScore,
      candidate,
    };
  });

  // ─── STEP 5: Decide mirror vs. complement (70/30 split) ───

  const roll = Math.random(); // 0-1
  const useComplement = roll > 0.70; // 30% chance of complement match

  let bestMatch: typeof scored[0];
  let matchType: MatchType;

  if (useComplement && scored.some(s => s.complementScore > 0.5)) {
    // Pick best complement match (must have minimum quality)
    scored.sort((a, b) => b.complementScore - a.complementScore);
    bestMatch = scored[0];
    matchType = 'COMPLEMENT';
  } else {
    // Pick best mirror match
    scored.sort((a, b) => b.mirrorScore - a.mirrorScore);
    bestMatch = scored[0];
    matchType = 'MIRROR';
  }

  // ─── STEP 6: Loneliness-aware safety routing ───

  // If seeker has high loneliness (score < 0.3), prefer LISTENER archetypes
  if (seeker.lonelinessScore !== null && seeker.lonelinessScore < 0.3) {
    const listenerCandidates = scored.filter(
      s => s.candidate.empathyStyle === 'LISTENER'
    );
    if (listenerCandidates.length > 0) {
      // Re-sort by mirror score among listeners only
      listenerCandidates.sort((a, b) => b.mirrorScore - a.mirrorScore);
      bestMatch = listenerCandidates[0];
      matchType = 'MIRROR'; // Safety matches are always mirror
    }
  }

  // ─── STEP 7: Calculate resonance label ───

  const score = matchType === 'MIRROR'
    ? bestMatch.mirrorScore
    : bestMatch.complementScore;

  let resonanceLabel: ResonanceLabel;
  if (matchType === 'COMPLEMENT') {
    resonanceLabel = 'CURIOUS';  // Complement matches are always "Curious"
  } else if (score > 0.7) {
    resonanceLabel = 'STRONG';
  } else {
    resonanceLabel = 'WARM';
  }

  // ─── STEP 8: Small pool quality floor ───

  // If pool < 50 users, accept lower-quality matches
  // but never below 0.2 (completely incompatible)
  const qualityFloor = candidates.length < 50 ? 0.2 : 0.4;
  if (score < qualityFloor) {
    // No quality match available -- delay and retry
    return null;
  }

  return {
    matchedUserId: bestMatch.userId,
    matchType,
    resonanceScore: score,
    resonanceLabel,
  };
}

// ─── Helper: Euclidean distance (normalized) ───

function euclideanDistance(a: VibeVector, b: VibeVector): number {
  const dims = Object.keys(a) as (keyof VibeVector)[];
  const sumSquares = dims.reduce((sum, dim) => {
    const diff = a[dim] - b[dim];
    return sum + diff * diff;
  }, 0);
  // Max possible distance in 6 dimensions with range [-1, 1] each = sqrt(6 * 4) = sqrt(24)
  const maxDistance = Math.sqrt(24);
  return Math.sqrt(sumSquares) / maxDistance; // Normalize to 0-1
}
```

### 4.4 Match Cooldown and Re-Match Logic

```typescript
// Cooldown rules:
// - After "Pass the Torch": 24 hour cooldown
// - After match expires (no activity): 4 hour cooldown
// - After quest completed + parted ways: 12 hour cooldown
// - After quest completed + party added: immediate next match available
// - Priority matching: user who was no-showed gets 0 cooldown

// Re-match logic (Phase 2):
// - After 60 days, a "Parted Ways" match becomes eligible for re-match
// - Re-matched pairs get a fresh set of Conversation Cards
// - The match screen shows: "You crossed paths with [Title] before. New chapter?"
// - Both users must opt in to the re-match
```

### 4.5 Generated Title Logic

```typescript
// Titles are generated from the vibe vector, not from a random pool
function generateTitle(vector: VibeVector): string {
  const archetypes = [
    { name: 'Wanderer',    condition: (v: VibeVector) => v.introExtro < -0.3 && v.socialEnergy < 0 },
    { name: 'Seeker',      condition: (v: VibeVector) => v.thoughtType < -0.5 },
    { name: 'Dreamer',     condition: (v: VibeVector) => v.thoughtType < 0 && v.aestheticWarmth < 0 },
    { name: 'Guardian',    condition: (v: VibeVector) => v.empathyAxis < -0.3 },
    { name: 'Spark',       condition: (v: VibeVector) => v.introExtro > 0.3 && v.socialEnergy > 0.3 },
    { name: 'Pathfinder',  condition: (v: VibeVector) => v.socialEnergy > 0.5 },
    { name: 'Weaver',      condition: (v: VibeVector) => v.empathyAxis > 0 && v.currentNeed < 0 },
    { name: 'Sage',        condition: (v: VibeVector) => v.thoughtType < -0.5 && v.empathyAxis < 0 },
    { name: 'Beacon',      condition: (v: VibeVector) => v.introExtro > 0 && v.empathyAxis < 0 },
    { name: 'Drifter',     condition: (v: VibeVector) => Math.abs(v.introExtro) < 0.3 && Math.abs(v.socialEnergy) < 0.3 },
  ];

  // Find first matching archetype, fallback to "Wanderer"
  const match = archetypes.find(a => a.condition(vector));
  return match?.name ?? 'Wanderer';
}
```

---

## 5. Real-Time Architecture

### 5.1 Channel Design

KindQuest uses Supabase Realtime with a clear channel naming convention:

```
Channel: match:{matchId}
  Purpose: All real-time events for a specific match
  Subscribers: Both matched users
  Events:
    - postgres_changes on chat_messages (new messages)
    - postgres_changes on conversation_cards (status changes)
    - postgres_changes on matches (status updates)
    - broadcast: "typing" (ephemeral typing indicator)
    - broadcast: "card_answer_submitted" (triggers reveal animation)
    - broadcast: "canvas_stroke" (shared pixel canvas data)
    - broadcast: "presence" (user entered/left the chat room -- NOT online/offline)

Channel: quest:{questId}
  Purpose: Real-time quest status
  Subscribers: Quest participants
  Events:
    - postgres_changes on quests (status changes)
    - broadcast: "arrived" (user is at the location)
    - broadcast: "qr_scanned" (verification in progress)

Channel: user:{userId}
  Purpose: Personal notifications and match updates
  Subscribers: Single user
  Events:
    - postgres_changes on matches (new match created for this user)
    - postgres_changes on notifications (new notification)
```

### 5.2 Simultaneous Card Reveal

The card reveal is the most latency-sensitive real-time interaction. Here is the flow:

```
User A submits answer    User B submits answer
       |                        |
       v                        v
  Edge Function:           Edge Function:
  store answer,            store answer,
  check if both done       check if both done
       |                        |
       v                        v
  (only one answered)      (both answered!)
       |                        |
       |                        v
       |                 Update card status
       |                 to BOTH_ANSWERED
       |                        |
       v                        v
  ┌─────────── Postgres Change Event ───────────┐
  │  table: conversation_cards                    │
  │  event: UPDATE                                │
  │  filter: match_id = {matchId}                 │
  │  new: { status: 'BOTH_ANSWERED' }             │
  └───────────────────────────────────────────────┘
       |                        |
       v                        v
  Client A sees:           Client B sees:
  "Ready to reveal!"      "Ready to reveal!"
       |                        |
       v                        v
  Both tap "Reveal"        Both tap "Reveal"
  (or auto-reveal          (or auto-reveal
   after 5 seconds)         after 5 seconds)
       |                        |
       v                        v
  Call reveal-card         Call reveal-card
  Edge Function            Edge Function
       |                        |
       v                        v
  ┌─── Card status set to REVEALED ───┐
  │  Both answers now visible          │
  │  Celebration animation triggers    │
  └────────────────────────────────────┘
```

**Key design decision:** The reveal is triggered by a Postgres row update, not a broadcast. This means even if one client temporarily disconnects and reconnects, they will see the updated card status from the database. Broadcasts are ephemeral and would be lost.

**Auto-reveal timer:** If both answers are submitted but neither user taps "Reveal" within 30 seconds, the server auto-reveals. This prevents a stall state.

### 5.3 Shared Pixel Canvas

The pixel canvas mini-game uses **Broadcast** (not Postgres changes) because:
- Stroke data is high-frequency (multiple events per second while drawing)
- Strokes are ephemeral during the session
- The final canvas image is saved to Supabase Storage only when the session ends

```typescript
// Client-side: sending a canvas stroke
supabase.channel(`match:${matchId}`)
  .send({
    type: 'broadcast',
    event: 'canvas_stroke',
    payload: {
      userId: myUserId,
      points: [{ x: 12, y: 34 }, { x: 13, y: 35 }], // Pixel coordinates
      color: '#8fae8b',
      tool: 'pencil', // pencil | eraser
      timestamp: Date.now(),
    }
  });

// Client-side: receiving strokes
supabase.channel(`match:${matchId}`)
  .on('broadcast', { event: 'canvas_stroke' }, (payload) => {
    // Apply stroke to local Skia canvas
    drawStroke(payload.payload);
  });
```

**Canvas size:** 64x64 pixels (true pixel art scale). Small enough to sync efficiently, large enough to be expressive.

**Conflict resolution:** Last-write-wins at the pixel level. Both users can draw simultaneously. If they draw on the same pixel at the same time, whichever stroke arrives last at each client wins. For a collaborative art tool, this is acceptable -- pixel-art at 64x64 has low collision probability.

### 5.4 Quest Status Updates

```typescript
// Both users subscribe to quest channel
const questChannel = supabase.channel(`quest:${questId}`);

// Listen for arrival broadcasts
questChannel.on('broadcast', { event: 'arrived' }, ({ payload }) => {
  // Show "Your companion has arrived!" or "You're both here!"
  updateArrivalUI(payload.userId);
});

// Listen for QR verification
questChannel.on('postgres_changes', {
  event: 'UPDATE',
  schema: 'public',
  table: 'quests',
  filter: `id=eq.${questId}`,
}, (payload) => {
  if (payload.new.user1_verified && payload.new.user2_verified) {
    // QUEST COMPLETE -- trigger celebration animation
    showQuestComplete(payload.new);
  }
});
```

### 5.5 Typing Indicators

Per spec: typing indicators are allowed, but online/offline status is NOT.

```typescript
// Send typing signal (debounced, max 1 per 3 seconds)
let lastTypingBroadcast = 0;
function onTextChange() {
  if (Date.now() - lastTypingBroadcast > 3000) {
    supabase.channel(`match:${matchId}`)
      .send({ type: 'broadcast', event: 'typing', payload: { userId: myUserId } });
    lastTypingBroadcast = Date.now();
  }
}

// Receive typing signal -- show for 4 seconds then hide
questChannel.on('broadcast', { event: 'typing' }, ({ payload }) => {
  if (payload.userId !== myUserId) {
    showTypingIndicator();
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(hideTypingIndicator, 4000);
  }
});
```

**No Presence tracking for online/offline.** Supabase Realtime has a Presence feature, but KindQuest deliberately does NOT use it. Per the spec, showing "online" status creates "they're online but ignoring me" anxiety. The only presence signal is "currently in the chat room" (entered/left), not "currently using the app."

---

## 6. Security & Privacy Architecture

### 6.1 End-to-End Encryption for Chat

**Approach:** Client-side encryption using X25519 key exchange + XChaCha20-Poly1305 symmetric encryption.

```
┌──────────────────────────────────────────────────┐
│                 KEY EXCHANGE FLOW                  │
├──────────────────────────────────────────────────┤
│                                                    │
│  On account creation:                              │
│    1. Client generates X25519 keypair              │
│    2. Private key stored in expo-secure-store      │
│    3. Public key uploaded to user profile           │
│       (public_encryption_key column)               │
│                                                    │
│  On match creation:                                │
│    1. Client fetches companion's public key         │
│    2. Derives shared secret via X25519 DH          │
│    3. Shared secret used as symmetric key           │
│                                                    │
│  On message send:                                  │
│    1. Generate random nonce                         │
│    2. Encrypt plaintext with XChaCha20-Poly1305    │
│       using shared secret + nonce                  │
│    3. Store ciphertext + nonce in database          │
│                                                    │
│  On message receive:                               │
│    1. Fetch ciphertext + nonce from database        │
│    2. Decrypt with shared secret + nonce            │
│    3. Display plaintext                             │
│                                                    │
│  The server NEVER sees plaintext messages.          │
│  Supabase stores only ciphertext.                  │
└──────────────────────────────────────────────────┘
```

**Library:** `tweetnacl-js` (or `libsodium-wrappers` for React Native). Both provide X25519 + XChaCha20-Poly1305.

**Trade-off:** True E2E encryption means the server cannot perform sentiment analysis on message content. The spec requires sentiment monitoring for safety. Resolution: **Sentiment analysis runs on the client side** using a lightweight model (e.g., `onnxruntime-react-native` with a small sentiment classifier). If the client-side model flags a message, the client sends a redacted alert to the server (flag + category, NOT the message text). This preserves E2E while enabling safety monitoring.

**Key backup:** If a user loses their device, their private key is lost. Chat history cannot be decrypted. This is acceptable for a social app (chat history is not critical data). On new device login, a new keypair is generated and future messages use the new key. Historical messages show "Messages from a previous session cannot be decrypted."

### 6.2 .edu Email Verification Flow

```
1. User enters email (e.g., jcha0123@student.monash.edu)
2. Client sends email to /auth/validate-email Edge Function
3. Edge Function:
   a. Regex validates: /@student\.monash\.edu$/
   b. Checks SHA-256(email) not in users.email_hash (no duplicate accounts)
   c. Calls supabase.auth.admin.generateLink({ type: 'magiclink', email })
   d. Supabase sends magic link email
4. User taps link in email -> opens app via deep link
5. App exchanges token -> Supabase session created
6. Edge Function creates User record with email_hash = SHA-256(email)
7. Original email is NEVER stored. Only the hash.
```

**Multi-campus expansion:** The email domain whitelist is a config table, not hardcoded:

```sql
CREATE TABLE allowed_email_domains (
  domain TEXT PRIMARY KEY,          -- 'student.monash.edu'
  university_name TEXT NOT NULL,    -- 'monash_clayton'
  is_active BOOLEAN DEFAULT true
);
```

### 6.3 Hashing and Anonymization

| Data | Method | Notes |
|---|---|---|
| Email | SHA-256 hash | Stored as `email_hash`. Original email never persisted. |
| First name | AES-256-GCM encryption | Encrypted at rest, decrypted only for post-quest reveal. Key managed by Supabase Vault. |
| Vibe Check answers | Column-level encryption | Supabase Vault (pgsodium) encrypts sensitive columns. |
| Loneliness score | Ephemeral + encrypted | Stored with 24h TTL, auto-purged by cron. |
| Device fingerprint | SHA-256 hash | Used only for multi-account detection, not tracking. |
| Chat messages | E2E encrypted (client-side) | Server stores ciphertext only. |
| Location during quest | Ephemeral | Stored only during active quest, deleted on completion/expiry. |

### 6.4 GDPR-Compliant Data Deletion

```
Account Deletion Flow:
1. User taps "Delete Account" in settings
2. Confirmation screen: "This will permanently delete all your data within 48 hours."
3. On confirm:
   a. Set user.deletedAt = now()
   b. Immediately:
      - Revoke all auth sessions
      - Remove expo push token
      - Set all active matches to EXPIRED
      - Send "companion's story has ended" message to all active match partners
   c. After 48 hours (cron job):
      - Hard delete User record (CASCADE deletes related records)
      - Delete all chat messages where sender_id = userId
      - Delete from Supabase Auth
      - Delete any Supabase Storage files for this user
      - Log deletion completion (audit trail, no user data)
```

**Chat deletion nuance:** When a user deletes their account, their messages in shared chat rooms are replaced with "[Message deleted]" for the other user. The other user's messages remain visible to them but the conversation is marked as archived.

### 6.5 Rate Limiting and Anti-Abuse

```
Rate Limits (enforced at Edge Function level):

- Auth/OTP requests: 3 per email per hour
- Message sending: 60 per minute per user (prevents spam)
- Card answer submission: 1 per card per user (enforced by unique constraint)
- Report filing: 5 per day per user
- Match requests: 1 per cooldown period
- QR generation: 3 per quest (prevents token farming)
- API calls (general): 100 per minute per user

Implementation: Upstash Redis (or Supabase Edge Function memory) with sliding window counters.
```

**Anti-multi-account:** Device fingerprint (hashed) is checked at signup. If a device fingerprint already exists on another account, the signup proceeds but the account is flagged for manual review. This catches most casual multi-account abuse without blocking legitimate device reuse (e.g., secondhand phones).

### 6.6 QR Code Security

```
QR Token Structure (JWT):
{
  "sub": "user_id",          // Who this QR belongs to
  "quest": "quest_id",       // Which quest
  "iat": 1234567890,         // Issued at
  "exp": 1234568790,         // Expires in 15 minutes
  "nonce": "random_string"   // One-time use nonce
}

Signed with: HS256 using a per-quest secret derived from the Edge Function's signing key + quest ID.

Verification checks:
1. Signature valid?
2. Not expired?
3. quest_id matches the quest being verified?
4. sub (user_id) is the OTHER participant (not self-scan)?
5. nonce hasn't been used before (stored in Redis with TTL)?
6. Both users' locations within 200m of quest location?

If any check fails: "Verification failed. Make sure you're both at [Location]."
```

---

## 7. MVP Scope Cut

### 7.1 The Thesis to Prove

> "Strangers who are matched on psychographic compatibility and given structured real-world activities to do together will actually show up and meet."

Everything in MVP must directly serve proving or disproving this thesis.

### 7.2 Must-Have for MVP (Phase 1)

These features are load-bearing. Remove any one and the thesis cannot be tested.

```
ONBOARDING
  [x] .edu email signup (magic link)
  [x] 7-question Vibe Check
  [x] Starter avatar generation (3 items from answers)
  [x] Skin tone + hair style selection
  [x] Comfort preferences (gender preference, location avoidance)

MATCHING
  [x] Neuro-Context matching algorithm (70/30 mirror/complement)
  [x] One match at a time
  [x] Geo-fence filtering (Monash Clayton)
  [x] Loneliness-aware safety routing (Q6 -> Listener pairing)
  [x] Match expiry (72 hours no activity)

CHAT
  [x] Conversation Cards (5 per match)
  [x] Simultaneous submit + reveal mechanic
  [x] Free chat unlock after 3 cards
  [x] "Ready for Quest" mutual opt-in button
  [x] "Pass the Torch" graceful exit
  [x] Basic sentiment filtering (keyword-based, not ML)
  [x] Link blocking in first 24 hours

QUESTS
  [x] 4 quest types (Study, Talk, Explore, Fun)
  [x] 10+ pre-defined quest locations on Monash Clayton
  [x] 3-slot scheduling system
  [x] QR code generation + mutual scanning verification
  [x] Name reveal after verification
  [x] XP award on completion
  [x] No-show handling (grace period, consolation XP)

PROGRESSION
  [x] XP system (earn amounts from spec)
  [x] Level calculation (1-15 scale)
  [x] 8 avatar items (earned from quests)
  [x] Item equipping on avatar

SAFETY
  [x] One-tap reporting (4 categories)
  [x] Silent blocking
  [x] 30-min quest check-in (thumbs up/down/SOS)
  [x] Photo sharing blocked
  [x] No-show tracking with progressive cooldown

NOTIFICATIONS
  [x] New match (push)
  [x] Quest reminder - 2 hours before (push)
  [x] Quest check-in - 30 min into quest (push)
  [x] 2-push-per-day cap

PRIVACY
  [x] Email hashing (never store plaintext)
  [x] E2E encrypted chat
  [x] Ephemeral loneliness scores
  [x] Account deletion (48-hour purge)
  [x] Ephemeral location (quest-time only)
```

### 7.3 Nice-to-Have for MVP (include if time permits)

These improve the experience but the thesis can be tested without them.

```
  [ ] Pixel-art chat room visuals (room theming based on combined vibes)
  [ ] Pixel-art loading animations
  [ ] Avatar reveal animation during onboarding
  [ ] Ambient sound (lo-fi toggle)
  [ ] Session summary on app close
  [ ] "Add to Party" after quest (can test with just "Part Ways")
  [ ] Daily interaction cap (3 cards/day) -- may hinder testing velocity
  [ ] 20-minute session nudge
  [ ] Weekly reflection summary
```

### 7.4 Defer to Phase 2

These are explicitly out of scope for MVP.

```
  Party system (persistent friends list)
  Group Quests (3-4 person)
  Mentor system (Level 15)
  Mini-games (Pixel Canvas, Would You Rather, Song Swap)
  Chapter system (quest arcs)
  Custom quests (Level 10)
  Journal prompts (solo activity while waiting)
  Re-match after 60 days
  Cross-campus matching
  Multi-campus support
  Expanded avatar catalogue (20+ items)
  Sound design (UI sounds, chimes)
  High-contrast / accessibility mode
  Sponsored quests
  Admin moderation dashboard
```

### 7.5 Feature Dependency Map

```
                    .edu Email Auth
                         |
                    Vibe Check Quiz
                         |
                   Avatar Generation
                         |
                  ┌──────┴──────┐
                  |             |
            Matching Engine    Geo-fence Check
                  |             |
                  └──────┬──────┘
                         |
                    Match Created
                         |
                 ┌───────┴───────┐
                 |               |
           Chat Room       Conversation Cards
                 |               |
                 |        Card Submit + Reveal
                 |               |
                 |        3 Cards Completed
                 |               |
                 └───────┬───────┘
                         |
                ┌────────┴────────┐
                |                 |
          Free Chat          "Ready for Quest"
                              (mutual opt-in)
                                 |
                           Quest Created
                                 |
                         Quest Scheduling
                              (3 slots)
                                 |
                      ┌──────────┴──────────┐
                      |                     |
                  QR Generation        Location Check
                      |                     |
                      └──────────┬──────────┘
                                 |
                          QR Verification
                           (mutual scan)
                                 |
                     ┌───────────┴───────────┐
                     |                       |
               Name Reveal              XP + Item Award
                     |                       |
                     |                  Level Check
                     |                       |
                     └───────────┬───────────┘
                                 |
                          Quest Complete
                                 |
                    ┌────────────┴────────────┐
                    |                         |
              "Add to Party"           "Part Ways"
              (Phase 2)                (MVP: default)
```

### 7.6 Estimated MVP Build Timeline

For a solo developer working full-time:

```
Week 1-2:   Project setup, auth flow, database schema, basic navigation
Week 3-4:   Onboarding flow (Vibe Check + avatar), user profile
Week 5-6:   Matching algorithm, match display, geo-fencing
Week 7-8:   Chat system (Conversation Cards, submit/reveal, free chat)
Week 9-10:  Quest system (creation, scheduling, location management)
Week 11-12: QR verification, name reveal, XP/leveling, item system
Week 13:    Notifications, reporting/blocking, safety features
Week 14:    Polish, bug fixes, TestFlight/internal testing
Week 15-16: Beta testing with 20 Monash students (ambassador program)

Total: ~4 months to beta
```

---

## 8. Project Structure

### 8.1 Monorepo Layout

```
KindQuest/
├── README.md
├── idea.md                           # Product spec (existing)
├── ARCHITECTURE.md                   # This document
│
├── apps/
│   ├── mobile/                       # Expo React Native app
│   │   ├── app/                      # Expo Router file-based routes
│   │   │   ├── _layout.tsx           # Root layout (providers, fonts)
│   │   │   ├── index.tsx             # Entry: splash -> auth check -> route
│   │   │   │
│   │   │   ├── (auth)/               # Auth screens (no tab bar)
│   │   │   │   ├── _layout.tsx
│   │   │   │   ├── welcome.tsx       # Welcome screen
│   │   │   │   ├── login.tsx         # Email input + magic link
│   │   │   │   └── verify.tsx        # OTP/magic link verification
│   │   │   │
│   │   │   ├── (onboarding)/         # Onboarding flow (no tab bar)
│   │   │   │   ├── _layout.tsx
│   │   │   │   ├── vibe-check.tsx    # 7-question quiz (paginated)
│   │   │   │   ├── avatar-reveal.tsx # Starter avatar reveal animation
│   │   │   │   ├── customize.tsx     # Skin tone + hair selection
│   │   │   │   └── preferences.tsx   # Comfort preferences (optional)
│   │   │   │
│   │   │   ├── (main)/              # Main app (with tab bar)
│   │   │   │   ├── _layout.tsx      # Tab navigator layout
│   │   │   │   ├── home.tsx         # Current match / waiting screen
│   │   │   │   ├── chat/
│   │   │   │   │   ├── [matchId].tsx    # Chat room for a specific match
│   │   │   │   │   └── cards/
│   │   │   │   │       └── [cardId].tsx # Card answer + reveal screen
│   │   │   │   ├── quest/
│   │   │   │   │   ├── [questId].tsx        # Quest details + scheduling
│   │   │   │   │   ├── [questId]/qr.tsx     # QR code display + scanner
│   │   │   │   │   └── [questId]/complete.tsx # Quest complete celebration
│   │   │   │   ├── profile.tsx      # Own profile, avatar, items, XP
│   │   │   │   └── settings.tsx     # Preferences, account deletion, logout
│   │   │   │
│   │   │   └── +not-found.tsx       # 404 handler
│   │   │
│   │   ├── components/
│   │   │   ├── ui/                  # Design system primitives
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   ├── Text.tsx         # Themed text (pixel font / body font)
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── Slider.tsx       # For Q6 loneliness slider
│   │   │   │   ├── Modal.tsx
│   │   │   │   ├── Toast.tsx
│   │   │   │   └── LoadingPixel.tsx # Pixel-art loading animation
│   │   │   │
│   │   │   ├── avatar/
│   │   │   │   ├── AvatarRenderer.tsx     # Composites sprite layers into avatar
│   │   │   │   ├── AvatarEditor.tsx       # Customization interface
│   │   │   │   └── AvatarPreview.tsx      # Small avatar display (chat, match)
│   │   │   │
│   │   │   ├── chat/
│   │   │   │   ├── ChatRoom.tsx           # Chat room container with pixel-art BG
│   │   │   │   ├── MessageBubble.tsx      # Individual message
│   │   │   │   ├── ConversationCard.tsx   # Card prompt + answer input
│   │   │   │   ├── CardReveal.tsx         # Simultaneous reveal animation
│   │   │   │   ├── TypingIndicator.tsx
│   │   │   │   └── ChatInput.tsx          # Text input (disabled until 3 cards)
│   │   │   │
│   │   │   ├── quest/
│   │   │   │   ├── QuestCard.tsx          # Quest preview (type, location, reward)
│   │   │   │   ├── TimeSlotPicker.tsx     # 3-slot scheduling UI
│   │   │   │   ├── QRGenerator.tsx        # QR code display
│   │   │   │   ├── QRScanner.tsx          # Camera-based QR scanner
│   │   │   │   ├── QuestCheckIn.tsx       # 30-min check-in (thumbs/SOS)
│   │   │   │   └── QuestComplete.tsx      # Celebration + name reveal + reward
│   │   │   │
│   │   │   ├── match/
│   │   │   │   ├── MatchCard.tsx          # Match display (avatar + resonance)
│   │   │   │   ├── WaitingScreen.tsx      # "Finding your wavelength..."
│   │   │   │   └── PassTheTorch.tsx       # Graceful exit confirmation
│   │   │   │
│   │   │   ├── profile/
│   │   │   │   ├── XPBar.tsx              # XP progress visualization
│   │   │   │   ├── LevelBadge.tsx
│   │   │   │   ├── ItemGrid.tsx           # Owned avatar items
│   │   │   │   └── QuestHistory.tsx       # Past quests list
│   │   │   │
│   │   │   └── safety/
│   │   │       ├── ReportModal.tsx        # One-tap report (shield icon)
│   │   │       ├── BlockConfirm.tsx       # Block confirmation
│   │   │       └── SOSButton.tsx          # Emergency alert
│   │   │
│   │   ├── lib/
│   │   │   ├── supabase.ts               # Supabase client initialization
│   │   │   ├── auth.ts                   # Auth helpers (session, logout)
│   │   │   ├── encryption.ts             # E2E encryption (X25519 + XChaCha20)
│   │   │   ├── realtime.ts               # Supabase Realtime channel management
│   │   │   ├── notifications.ts          # Expo push notification registration
│   │   │   ├── location.ts               # Geo-fence checking, location permissions
│   │   │   ├── qr.ts                     # QR generation + scanning helpers
│   │   │   ├── xp.ts                     # XP calculation + level thresholds
│   │   │   └── sentiment.ts              # Client-side sentiment analysis
│   │   │
│   │   ├── hooks/
│   │   │   ├── useMatch.ts               # Current match state + subscription
│   │   │   ├── useChat.ts                # Chat messages + realtime subscription
│   │   │   ├── useCards.ts               # Conversation card state
│   │   │   ├── useQuest.ts               # Quest state + realtime
│   │   │   ├── useProfile.ts             # User profile + avatar
│   │   │   ├── useLocation.ts            # Location permission + current location
│   │   │   └── useNotifications.ts       # Push notification handlers
│   │   │
│   │   ├── stores/                       # Zustand state management
│   │   │   ├── authStore.ts
│   │   │   ├── matchStore.ts
│   │   │   ├── chatStore.ts
│   │   │   └── profileStore.ts
│   │   │
│   │   ├── constants/
│   │   │   ├── theme.ts                  # Kind Vibe design tokens (colors, fonts, spacing)
│   │   │   ├── xpTable.ts                # XP thresholds per level
│   │   │   ├── questLocations.ts         # Monash Clayton POIs (seed data)
│   │   │   └── cardPrompts.ts            # Conversation card prompt pool
│   │   │
│   │   ├── assets/
│   │   │   ├── sprites/                  # Pixel-art sprite sheets
│   │   │   │   ├── avatar-base.png       # Base body sprite sheet
│   │   │   │   ├── avatar-hair.png       # Hair variants
│   │   │   │   ├── items/                # Individual item sprites
│   │   │   │   │   ├── coffee-badge.png
│   │   │   │   │   ├── trailblazer-boots.png
│   │   │   │   │   └── ...
│   │   │   │   └── rooms/                # Chat room backgrounds
│   │   │   │       ├── rain.png
│   │   │   │       ├── campfire.png
│   │   │   │       └── ...
│   │   │   ├── fonts/
│   │   │   │   ├── PressStart2P-Regular.ttf
│   │   │   │   └── Inter-Variable.ttf
│   │   │   └── images/                   # Static images (welcome screen, etc.)
│   │   │
│   │   ├── app.json                      # Expo config
│   │   ├── eas.json                      # EAS Build config
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── babel.config.js
│   │
│   └── web/                              # Landing page (Next.js on Vercel)
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx                  # Landing page
│       │   └── privacy/
│       │       └── page.tsx              # Privacy policy
│       ├── package.json
│       └── next.config.js
│
├── packages/
│   └── shared/                           # Shared types + constants
│       ├── types/
│       │   ├── index.ts                  # Exported types matching Prisma schema
│       │   ├── match.ts
│       │   ├── quest.ts
│       │   ├── chat.ts
│       │   └── user.ts
│       ├── constants/
│       │   ├── xp.ts                     # XP values + level thresholds
│       │   └── enums.ts                  # Shared enums (mirroring Prisma)
│       └── package.json
│
├── supabase/
│   ├── config.toml                       # Supabase local dev config
│   ├── seed.sql                          # Seed data (quest locations, card prompts, avatar items)
│   │
│   ├── migrations/                       # Database migrations (generated by Prisma)
│   │   └── ...
│   │
│   └── functions/                        # Supabase Edge Functions (Deno)
│       ├── _shared/
│       │   ├── cors.ts                   # CORS headers
│       │   ├── auth.ts                   # JWT validation helper
│       │   ├── db.ts                     # Database client (Prisma or raw pg)
│       │   └── push.ts                   # Expo Push API client
│       │
│       ├── auth-validate-email/
│       │   └── index.ts
│       ├── auth-delete-account/
│       │   └── index.ts
│       │
│       ├── onboarding-submit/
│       │   └── index.ts
│       │
│       ├── matching-find/
│       │   ├── index.ts
│       │   ├── encode.ts                # Vibe vector encoding
│       │   ├── algorithm.ts             # Matching algorithm
│       │   └── titles.ts               # Generated title logic
│       │
│       ├── chat-submit-card/
│       │   └── index.ts
│       ├── chat-reveal-card/
│       │   └── index.ts
│       │
│       ├── quest-ready/
│       │   └── index.ts
│       ├── quest-select-slot/
│       │   └── index.ts
│       ├── quest-generate-qr/
│       │   └── index.ts
│       ├── quest-verify-qr/
│       │   └── index.ts
│       ├── quest-check-in/
│       │   └── index.ts
│       │
│       ├── party-add/
│       │   └── index.ts
│       ├── party-remove/
│       │   └── index.ts
│       │
│       ├── moderation-report/
│       │   └── index.ts
│       ├── moderation-block/
│       │   └── index.ts
│       │
│       ├── notifications-send/
│       │   └── index.ts
│       │
│       └── cron/
│           ├── quest-reminders/
│           │   └── index.ts
│           ├── match-expiry/
│           │   └── index.ts
│           ├── cleanup-loneliness/
│           │   └── index.ts
│           └── hard-delete-accounts/
│               └── index.ts
│
├── prisma/
│   └── schema.prisma                     # Database schema (source of truth)
│
├── .github/
│   └── workflows/
│       ├── test.yml                      # Run tests on PR
│       └── deploy-functions.yml          # Deploy Edge Functions on merge to main
│
├── .env.example                          # Environment variable template
├── .gitignore
├── package.json                          # Root package.json (workspace config)
├── turbo.json                            # Turborepo config (if using monorepo tooling)
└── tsconfig.base.json                    # Shared TypeScript config
```

### 8.2 Key Architectural Decisions in Project Structure

**Monorepo with `apps/` and `packages/`.** The mobile app and landing page share types and constants through `packages/shared`. This prevents type drift between client and server.

**Supabase Edge Functions are organized by domain.** Each function is a single responsibility. `matching-find/` contains the algorithm, encoding, and title logic as separate modules within one deployable function.

**Prisma schema lives at the root.** It is the single source of truth for the database. Supabase migrations are generated from Prisma (`prisma migrate dev`), then applied to the Supabase instance.

**State management with Zustand.** Lightweight, no boilerplate, works well with React Native. Stores are thin -- most state comes from Supabase subscriptions via custom hooks.

**Design tokens in `constants/theme.ts`.** The Kind Vibe palette, typography scale, spacing, and animation durations are centralized here. Every component imports from this file, ensuring visual consistency.

### 8.3 Environment Variables

```bash
# .env.example

# Supabase
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key  # Edge Functions only, never in client

# Database (for Prisma migrations)
DATABASE_URL=postgres://...pooler connection
DIRECT_URL=postgres://...direct connection

# Expo Push
EXPO_PUSH_ACCESS_TOKEN=your-expo-push-token

# QR Signing
QR_SIGNING_SECRET=your-secret-key

# Sentry
SENTRY_DSN=https://...

# PostHog
POSTHOG_API_KEY=your-posthog-key
POSTHOG_HOST=https://app.posthog.com
```

---

## Appendix A: XP and Level Thresholds

```typescript
// packages/shared/constants/xp.ts

export const XP_AWARDS = {
  COMPLETE_ONBOARDING: 50,
  FINISH_3_CARDS: 30,
  COMPLETE_QUEST: 150,
  ADDED_TO_PARTY: 75,
  COMPLETE_5_QUESTS_BONUS: 300,
  NO_SHOW_CONSOLATION: 50,
} as const;

export const LEVEL_THRESHOLDS = [
  { level: 1,  xp: 0 },
  { level: 2,  xp: 200 },    // Unlock: second avatar color palette
  { level: 3,  xp: 350 },
  { level: 4,  xp: 500 },
  { level: 5,  xp: 700 },    // Unlock: Group Quests
  { level: 6,  xp: 900 },
  { level: 7,  xp: 1100 },
  { level: 8,  xp: 1300 },
  { level: 9,  xp: 1500 },
  { level: 10, xp: 1800 },   // Unlock: Custom Quests, Cross-campus matching
  { level: 11, xp: 2100 },
  { level: 12, xp: 2400 },
  { level: 13, xp: 2700 },
  { level: 14, xp: 3000 },
  { level: 15, xp: 3500 },   // Unlock: Mentor status
] as const;

export function calculateLevel(xp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i].xp) {
      return LEVEL_THRESHOLDS[i].level;
    }
  }
  return 1;
}
```

## Appendix B: Seed Data - Monash Clayton Quest Locations

```typescript
// constants/questLocations.ts

export const MONASH_CLAYTON_LOCATIONS = [
  {
    name: "Matheson Library, Level 2",
    description: "Quiet study floor with group tables near the windows.",
    latitude: -37.9105,
    longitude: 145.1363,
    questTypes: ["STUDY"],
    isIndoor: true,
    hasElevator: true,
    servesAlcohol: false,
    isEvening: false,
  },
  {
    name: "Sir John's Bar & Grill",
    description: "Campus bar with outdoor seating. Good for a casual chat.",
    latitude: -37.9113,
    longitude: 145.1340,
    questTypes: ["TALK", "FUN"],
    isIndoor: false,
    hasElevator: false,
    servesAlcohol: true,
    isEvening: false,
  },
  {
    name: "Jock Marshall Reserve",
    description: "A peaceful bushland trail right on campus. Hidden bench near the creek.",
    latitude: -37.9140,
    longitude: 145.1380,
    questTypes: ["EXPLORE"],
    isIndoor: false,
    hasElevator: false,
    servesAlcohol: false,
    isEvening: false,
  },
  {
    name: "Campus Centre Food Court",
    description: "Bustling food hall. Grab lunch and find a shared table.",
    latitude: -37.9108,
    longitude: 145.1335,
    questTypes: ["TALK", "FUN"],
    isIndoor: true,
    hasElevator: true,
    servesAlcohol: false,
    isEvening: false,
  },
  {
    name: "Monash Sport Recreation Centre",
    description: "Indoor courts, table tennis, and a chill vibe.",
    latitude: -37.9095,
    longitude: 145.1310,
    questTypes: ["FUN"],
    isIndoor: true,
    hasElevator: true,
    servesAlcohol: false,
    isEvening: false,
  },
  {
    name: "Robert Blackwood Hall Lawn",
    description: "Open green space in front of the concert hall. Good for sitting and talking.",
    latitude: -37.9120,
    longitude: 145.1345,
    questTypes: ["TALK", "EXPLORE"],
    isIndoor: false,
    hasElevator: false,
    servesAlcohol: false,
    isEvening: false,
  },
  {
    name: "Hargrave-Andrew Library, Ground Floor",
    description: "The main library. Collaborative study zones on the ground floor.",
    latitude: -37.9112,
    longitude: 145.1355,
    questTypes: ["STUDY"],
    isIndoor: true,
    hasElevator: true,
    servesAlcohol: false,
    isEvening: false,
  },
  {
    name: "The Wholefoods Cafe",
    description: "Cozy campus cafe. Order something warm.",
    latitude: -37.9115,
    longitude: 145.1350,
    questTypes: ["TALK"],
    isIndoor: true,
    hasElevator: false,
    servesAlcohol: false,
    isEvening: false,
  },
  {
    name: "Engineering Faculty Courtyard",
    description: "Quiet courtyard between the engineering buildings. Benches and shade.",
    latitude: -37.9100,
    longitude: 145.1370,
    questTypes: ["STUDY", "TALK"],
    isIndoor: false,
    hasElevator: false,
    servesAlcohol: false,
    isEvening: false,
  },
  {
    name: "Monash University Bus Loop",
    description: "The main bus interchange. Meet here before an Explore Quest.",
    latitude: -37.9085,
    longitude: 145.1330,
    questTypes: ["EXPLORE"],
    isIndoor: false,
    hasElevator: false,
    servesAlcohol: false,
    isEvening: false,
  },
];

// Campus center coordinates for geo-fencing
export const MONASH_CLAYTON_CENTER = {
  latitude: -37.9105,
  longitude: 145.1350,
  radiusKm: 2.0,
};
```

## Appendix C: Conversation Card Prompt Pool

```typescript
// constants/cardPrompts.ts

export const CARD_PROMPTS = {
  standard: [
    "What's a hill you'd die on that's completely unimportant?",
    "Describe your perfect lazy Sunday in 3 words.",
    "What's a song that makes you feel understood?",
    "If you could teleport anywhere right now, where?",
    "What's something you wish people asked you about?",
    "What's the last thing that made you laugh until you cried?",
    "If your life had a theme song, what would it be?",
    "What's a small thing that makes your whole day better?",
    "What's the best piece of advice you've ever ignored?",
    "If you could master any skill overnight, what would it be?",
    "What's a movie or show that changed how you see the world?",
    "What's something you believed as a kid that you wish were true?",
    "Describe the vibe of your ideal Friday night.",
    "What's the most interesting thing you've learned recently?",
    "If you had to eat one cuisine for the rest of your life?",
    "What's a question you've been thinking about lately?",
    "What would your autobiography be called?",
    "What's your go-to comfort food when everything is terrible?",
    "If you could have dinner with anyone (alive), who?",
    "What's something you're proud of that nobody knows about?",
  ],
  group: [
    "Everyone share: what's a controversial food opinion you hold?",
    "Go around: what's the most underrated spot on campus?",
    "Debate: is it okay to eat lunch alone? Why or why not?",
    "Everyone share: what's a song that defined your teenage years?",
    "Go around: what's your unpopular opinion about university?",
    "Everyone share: what would you do if you had a free week with no obligations?",
  ],
};
```

## Appendix D: Avatar Item Catalogue (MVP)

```typescript
// constants/avatarItems.ts

export const AVATAR_ITEMS_SEED = [
  // Starter items (earned from Vibe Check)
  { name: "Moonlight Glow",    category: "ENVIRONMENT_AURA", rarity: "STARTER", earnMethod: "Q1: Silence & Solitude", spriteKey: "aura-moonlight" },
  { name: "Spark Trail",       category: "ENVIRONMENT_AURA", rarity: "STARTER", earnMethod: "Q1: Noisy Group Chat", spriteKey: "aura-spark" },
  { name: "Ember Halo",        category: "ENVIRONMENT_AURA", rarity: "STARTER", earnMethod: "Q1: One Deep Conversation", spriteKey: "aura-ember" },
  { name: "Thought Bubble",    category: "HEAD_ITEM",        rarity: "STARTER", earnMethod: "Q3: Existential Questions", spriteKey: "head-thought" },
  { name: "Paintbrush",        category: "HEAD_ITEM",        rarity: "STARTER", earnMethod: "Q3: Creative Project", spriteKey: "head-paintbrush" },
  { name: "Worry Cloud",       category: "HEAD_ITEM",        rarity: "STARTER", earnMethod: "Q3: Worry About Tomorrow", spriteKey: "head-cloud" },
  { name: "Zzz Cap",           category: "HEAD_ITEM",        rarity: "STARTER", earnMethod: "Q3: Sleep Like a Rock", spriteKey: "head-zzz" },
  { name: "Cool Rain Palette", category: "COLOR_PALETTE",    rarity: "STARTER", earnMethod: "Q5: Rain on a Window", spriteKey: "palette-rain" },
  { name: "Warm Fire Palette", category: "COLOR_PALETTE",    rarity: "STARTER", earnMethod: "Q5: Campfire with Friends", spriteKey: "palette-fire" },
  { name: "Dawn Palette",      category: "COLOR_PALETTE",    rarity: "STARTER", earnMethod: "Q5: Sunrise Alone", spriteKey: "palette-dawn" },
  { name: "Neon Night Palette", category: "COLOR_PALETTE",   rarity: "STARTER", earnMethod: "Q5: Night Market", spriteKey: "palette-neon" },

  // Quest reward items
  { name: "Coffee Badge",      category: "BADGE",            rarity: "COMMON",  earnMethod: "Complete a Talk Quest at a cafe", spriteKey: "badge-coffee" },
  { name: "Trailblazer Boots", category: "FOOTWEAR",         rarity: "COMMON",  earnMethod: "Complete an Explore Quest", spriteKey: "feet-trailblazer" },
  { name: "Scholar's Scroll",  category: "BODY_ACCESSORY",   rarity: "RARE",    earnMethod: "Complete 3 Study Quests", spriteKey: "body-scroll" },
  { name: "Jester's Hat",      category: "HEAD_ITEM",        rarity: "COMMON",  earnMethod: "Complete a Fun Quest", spriteKey: "head-jester" },
  { name: "Companion's Ring",  category: "BODY_ACCESSORY",   rarity: "RARE",    earnMethod: "Stay in someone's Party for 30 days", spriteKey: "body-ring" },
  { name: "Sunrise Cloak",     category: "CAPE_CLOAK",       rarity: "RARE",    earnMethod: "Complete a quest before 9AM", spriteKey: "cape-sunrise" },
  { name: "Night Owl Wings",   category: "CAPE_CLOAK",       rarity: "RARE",    earnMethod: "Complete a quest after 7PM", spriteKey: "cape-owl" },
  { name: "Mentor's Crown",    category: "HEAD_ITEM",        rarity: "LEGENDARY", earnMethod: "Welcome 5 new users as a Mentor", spriteKey: "head-crown" },
];
```

---

## Summary: What To Build First

The recommended build order, optimized for unblocking dependencies:

1. **Supabase project setup** -- create project, enable PostGIS + pgcrypto extensions, configure auth with email OTP, set up Storage buckets for sprites.

2. **Prisma schema + migrations** -- deploy the schema above to Supabase. Seed quest locations, card prompts, and avatar items.

3. **Expo project scaffold** -- `npx create-expo-app` with Expo Router, install core dependencies, set up Supabase client, configure deep linking for magic links.

4. **Auth flow** -- email validation Edge Function, magic link login, session persistence with `expo-secure-store`. This unblocks everything else.

5. **Onboarding** -- Vibe Check quiz screens, avatar generation logic, onboarding submission Edge Function. This is the first complete user experience.

6. **Matching** -- implement the algorithm as an Edge Function, create the match display screen. This requires onboarding to be complete.

7. **Chat + Conversation Cards** -- the core interaction loop. Implement cards first (submit + reveal), then free chat. Set up Realtime subscriptions.

8. **Quests** -- quest creation (from Q7 answers), scheduling, QR verification, name reveal, XP/item awards. This is the thesis test.

9. **Safety layer** -- reporting, blocking, keyword filtering, push notifications with daily cap.

10. **Polish** -- pixel-art assets, animations, loading states, error messages in the Kind Vibe voice, accessibility labels.

Each numbered item should be a roughly 1-2 week sprint. The first 8 items produce a testable MVP. Items 9-10 are required before any external beta testing.
