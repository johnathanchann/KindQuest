-- KindQuest Seed Data: Monash Clayton Campus Pilot

-- Campus
insert into campuses (id, name, center_lat, center_lng, radius_km) values
  ('monash_clayton', 'Monash University — Clayton Campus', -37.9105, 145.1362, 2.0);

-- Campus Locations
insert into campus_locations (id, campus_id, name, lat, lng, type, comfort_tags) values
  ('matheson', 'monash_clayton', 'Matheson Library', -37.9112, 145.1340, 'library', '{"quiet","indoor","study"}'),
  ('hargrave', 'monash_clayton', 'Hargrave-Andrew Library', -37.9095, 145.1355, 'library', '{"quiet","indoor","study"}'),
  ('learning_commons', 'monash_clayton', 'Learning & Teaching Building', -37.9108, 145.1330, 'study_space', '{"indoor","study","group_friendly"}'),
  ('wholebean', 'monash_clayton', 'Wholebean Cafe', -37.9100, 145.1350, 'cafe', '{"indoor","casual","food"}'),
  ('campus_centre_cafe', 'monash_clayton', 'Campus Centre Cafe', -37.9115, 145.1365, 'cafe', '{"indoor","casual","food","busy"}'),
  ('nott_cafe', 'monash_clayton', 'The Notting Hill Hotel (Cafe Section)', -37.9080, 145.1390, 'cafe', '{"indoor","casual","food"}'),
  ('campus_green', 'monash_clayton', 'Campus Green', -37.9110, 145.1375, 'campus_green', '{"outdoor","open","daylight"}'),
  ('jock_marshall', 'monash_clayton', 'Jock Marshall Reserve', -37.9135, 145.1400, 'garden', '{"outdoor","nature","quiet","daylight"}'),
  ('robert_blackwood', 'monash_clayton', 'Robert Blackwood Hall', -37.9120, 145.1380, 'campus_landmark', '{"outdoor","landmark","daylight"}'),
  ('sculpture_walk', 'monash_clayton', 'Sculpture Walk', -37.9105, 145.1345, 'art_installation', '{"outdoor","art","quiet","daylight"}'),
  ('monash_sport', 'monash_clayton', 'Monash Sport Recreation Centre', -37.9145, 145.1360, 'rec_center', '{"indoor","active","group_friendly"}'),
  ('msa_common', 'monash_clayton', 'MSA Common Room (Campus Centre)', -37.9113, 145.1368, 'common_room', '{"indoor","casual","group_friendly"}');

-- Starter Avatar Items (cultural items included per UX simulation findings)
insert into avatar_items (id, name, category, rarity, source) values
  -- Starter items by archetype
  ('book', 'Book', 'accessory', 'common', 'starter'),
  ('starry_eyes', 'Starry Eyes', 'eyewear', 'common', 'starter'),
  ('cozy_scarf', 'Cozy Scarf', 'clothing', 'common', 'starter'),
  ('backpack', 'Backpack', 'accessory', 'common', 'starter'),
  ('compass', 'Compass', 'accessory', 'common', 'starter'),
  ('sneakers', 'Sneakers', 'clothing', 'common', 'starter'),
  ('heart_patch', 'Heart Patch', 'clothing', 'common', 'starter'),
  ('soft_hat', 'Soft Hat', 'headwear', 'common', 'starter'),
  ('warm_mug', 'Warm Mug', 'accessory', 'common', 'starter'),
  ('paintbrush', 'Paintbrush', 'accessory', 'common', 'starter'),
  ('headphones', 'Headphones', 'accessory', 'common', 'starter'),
  ('sketchbook', 'Sketchbook', 'accessory', 'common', 'starter'),
  ('tea_cup', 'Tea Cup', 'accessory', 'common', 'starter'),
  ('notebook', 'Notebook', 'accessory', 'common', 'starter'),
  ('plant', 'Plant', 'accessory', 'common', 'starter'),
  ('camera', 'Camera', 'accessory', 'common', 'starter'),
  ('map', 'Map', 'accessory', 'common', 'starter'),
  ('beanie', 'Beanie', 'headwear', 'common', 'starter'),

  -- Cultural headwear (UX fix: inclusion at first touchpoint)
  ('hijab', 'Hijab', 'headwear', 'common', 'starter'),
  ('turban', 'Turban', 'headwear', 'common', 'starter'),
  ('kippah', 'Kippah', 'headwear', 'common', 'starter'),
  ('headband', 'Headband', 'headwear', 'common', 'starter'),
  ('cap', 'Cap', 'headwear', 'common', 'starter'),

  -- Quest reward items
  ('study_lamp', 'Study Lamp', 'accessory', 'uncommon', 'quest'),
  ('chat_bubble', 'Chat Bubble', 'accessory', 'uncommon', 'quest'),
  ('compass_badge', 'Compass Badge', 'accessory', 'uncommon', 'quest'),
  ('party_hat', 'Party Hat', 'headwear', 'uncommon', 'quest');
