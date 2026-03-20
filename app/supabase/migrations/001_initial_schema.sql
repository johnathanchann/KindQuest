-- KindQuest Initial Schema
-- Monash University Pilot — Melbourne, Australia

-- ==========================================
-- CAMPUS & LOCATIONS
-- ==========================================

create table campuses (
  id text primary key,
  name text not null,
  center_lat double precision not null,
  center_lng double precision not null,
  radius_km double precision not null default 2.0,
  created_at timestamptz not null default now()
);

create table campus_locations (
  id text primary key,
  campus_id text not null references campuses(id),
  name text not null,
  lat double precision not null,
  lng double precision not null,
  type text not null, -- library, cafe, campus_green, garden, campus_landmark, etc.
  comfort_tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ==========================================
-- USERS & PROFILES
-- ==========================================

-- Extends Supabase auth.users
create table users (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text, -- null until revealed after first quest
  xp integer not null default 0,
  level integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_active_at timestamptz not null default now()
);

create table vibe_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  q1_recharge text not null,
  q2_empathy text not null,
  q3_two_am text not null,
  q4_weekend text not null,
  q5_vibe text not null,
  q6_loneliness double precision not null, -- 0.0 (lonely) to 1.0 (content) — SYSTEM ONLY
  q7_need text not null,
  match_vector double precision[] not null, -- 7D normalized vector
  archetype_label text not null,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  campus_id text not null references campuses(id),
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table comfort_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  gender_preference text default 'any', -- any, same, different
  avoid_bars boolean not null default false,
  avoid_outdoor boolean not null default false,
  created_at timestamptz not null default now()
);

-- ==========================================
-- AVATAR SYSTEM
-- ==========================================

create table avatar_items (
  id text primary key,
  name text not null,
  category text not null, -- headwear, eyewear, accessory, clothing, background
  rarity text not null default 'common', -- common, uncommon, rare
  source text not null, -- starter, quest, level_up
  sprite_url text,
  created_at timestamptz not null default now()
);

create table avatar_item_ownership (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  item_id text not null references avatar_items(id),
  earned_at timestamptz not null default now(),
  source text not null, -- onboarding, quest_study, quest_talk, etc.
  unique(user_id, item_id)
);

create table avatars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  equipped_items jsonb not null default '{}', -- { headwear: "beanie", eyewear: null, ... }
  base_color text not null default '#8fae8b',
  updated_at timestamptz not null default now()
);

-- ==========================================
-- MATCHING
-- ==========================================

create table matches (
  id uuid primary key default gen_random_uuid(),
  user1_id uuid not null references users(id),
  user2_id uuid not null references users(id),
  compatibility_score double precision not null,
  resonance_label text not null,
  status text not null default 'active', -- active, quest_ready, completed, expired, blocked
  partner_archetype text, -- cached for display
  chat_room_id uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  check (user1_id != user2_id)
);

create index idx_matches_user1 on matches(user1_id, status);
create index idx_matches_user2 on matches(user2_id, status);

-- ==========================================
-- CHAT SYSTEM
-- ==========================================

create table chat_rooms (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references matches(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Update matches to reference chat_rooms
alter table matches add constraint fk_chat_room
  foreign key (chat_room_id) references chat_rooms(id);

create table conversation_cards (
  id uuid primary key default gen_random_uuid(),
  chat_room_id uuid not null references chat_rooms(id) on delete cascade,
  prompt text not null,
  order_index integer not null,
  user1_id uuid not null references users(id),
  user2_id uuid not null references users(id),
  user1_response text,
  user2_response text,
  revealed boolean not null default false,
  revealed_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_cards_room on conversation_cards(chat_room_id, order_index);

create table messages (
  id uuid primary key default gen_random_uuid(),
  chat_room_id uuid not null references chat_rooms(id) on delete cascade,
  sender_id uuid not null references users(id),
  content text not null,
  type text not null default 'text', -- text, card_response, system
  created_at timestamptz not null default now()
);

create index idx_messages_room on messages(chat_room_id, created_at);

-- ==========================================
-- QUEST SYSTEM
-- ==========================================

create table quests (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id),
  type text not null, -- study, talk, explore, fun
  status text not null default 'pending', -- pending, accepted, active, completed, cancelled, expired
  location_id text references campus_locations(id),
  location_name text not null,
  location_lat double precision not null,
  location_lng double precision not null,
  scheduled_at timestamptz,
  verification_nonce text not null default encode(gen_random_bytes(32), 'hex'),
  xp_reward integer not null default 150,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table quest_participants (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references quests(id) on delete cascade,
  user_id uuid not null references users(id),
  arrived boolean not null default false,
  verified boolean not null default false,
  verified_at timestamptz,
  unique(quest_id, user_id)
);

-- ==========================================
-- PARTY SYSTEM (Phase 1 basic, Phase 2 full)
-- ==========================================

create table parties (
  id uuid primary key default gen_random_uuid(),
  name text,
  created_at timestamptz not null default now()
);

create table party_members (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references parties(id) on delete cascade,
  user_id uuid not null references users(id),
  role text not null default 'member', -- member, founder
  joined_at timestamptz not null default now(),
  unique(party_id, user_id)
);

-- ==========================================
-- SAFETY & MODERATION
-- ==========================================

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references users(id),
  reported_id uuid not null references users(id),
  reason text not null,
  details text,
  status text not null default 'pending', -- pending, reviewed, resolved
  created_at timestamptz not null default now()
);

create table blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references users(id),
  blocked_id uuid not null references users(id),
  created_at timestamptz not null default now(),
  unique(blocker_id, blocked_id)
);

-- ==========================================
-- NOTIFICATIONS
-- ==========================================

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type text not null, -- match_found, card_revealed, quest_reminder, quest_complete
  title text not null,
  body text not null,
  data jsonb default '{}',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_notifications_user on notifications(user_id, read, created_at desc);

-- Push notification tokens
create table push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token text not null unique,
  platform text not null, -- ios, android
  created_at timestamptz not null default now()
);

-- ==========================================
-- ROW LEVEL SECURITY
-- ==========================================

alter table users enable row level security;
alter table vibe_checks enable row level security;
alter table profiles enable row level security;
alter table comfort_preferences enable row level security;
alter table avatars enable row level security;
alter table avatar_item_ownership enable row level security;
alter table matches enable row level security;
alter table chat_rooms enable row level security;
alter table conversation_cards enable row level security;
alter table messages enable row level security;
alter table quests enable row level security;
alter table quest_participants enable row level security;
alter table reports enable row level security;
alter table blocks enable row level security;
alter table notifications enable row level security;
alter table push_tokens enable row level security;

-- Users can read/update their own data
create policy "Users read own data" on users
  for select using (auth.uid() = id);
create policy "Users update own data" on users
  for update using (auth.uid() = id);

-- Vibe checks: own only
create policy "Own vibe check" on vibe_checks
  for all using (auth.uid() = user_id);

-- Profiles: own only
create policy "Own profile" on profiles
  for all using (auth.uid() = user_id);

-- Comfort prefs: own only
create policy "Own comfort prefs" on comfort_preferences
  for all using (auth.uid() = user_id);

-- Avatars: own only for write, read for matched users
create policy "Own avatar write" on avatars
  for all using (auth.uid() = user_id);

-- Avatar items: own only
create policy "Own items" on avatar_item_ownership
  for all using (auth.uid() = user_id);

-- Matches: both users can read
create policy "Match participants read" on matches
  for select using (auth.uid() = user1_id or auth.uid() = user2_id);

-- Chat rooms: match participants only
create policy "Chat room access" on chat_rooms
  for select using (
    exists (
      select 1 from matches
      where matches.id = chat_rooms.match_id
      and (matches.user1_id = auth.uid() or matches.user2_id = auth.uid())
    )
  );

-- Cards: match participants only
create policy "Card access" on conversation_cards
  for all using (auth.uid() = user1_id or auth.uid() = user2_id);

-- Messages: chat room participants
create policy "Message read" on messages
  for select using (
    exists (
      select 1 from chat_rooms
      join matches on matches.id = chat_rooms.match_id
      where chat_rooms.id = messages.chat_room_id
      and (matches.user1_id = auth.uid() or matches.user2_id = auth.uid())
    )
  );
create policy "Message insert" on messages
  for insert with check (auth.uid() = sender_id);

-- Quests: participants only
create policy "Quest access" on quests
  for select using (
    exists (
      select 1 from quest_participants
      where quest_participants.quest_id = quests.id
      and quest_participants.user_id = auth.uid()
    )
  );

create policy "Quest participant access" on quest_participants
  for all using (auth.uid() = user_id);

-- Reports: own reports only
create policy "Own reports" on reports
  for insert with check (auth.uid() = reporter_id);

-- Blocks: own blocks only
create policy "Own blocks" on blocks
  for all using (auth.uid() = blocker_id);

-- Notifications: own only
create policy "Own notifications" on notifications
  for all using (auth.uid() = user_id);

-- Push tokens: own only
create policy "Own push tokens" on push_tokens
  for all using (auth.uid() = user_id);

-- CRITICAL: Q6 loneliness score is NEVER exposed to other users
-- The vibe_checks policy already restricts to own user_id
-- No join or view should ever expose q6_loneliness to another user

-- ==========================================
-- FUNCTIONS
-- ==========================================

-- Auto-create user record on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into users (id) values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Auto-update updated_at timestamp
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger users_updated_at before update on users
  for each row execute function update_updated_at();
create trigger profiles_updated_at before update on profiles
  for each row execute function update_updated_at();
create trigger avatars_updated_at before update on avatars
  for each row execute function update_updated_at();
