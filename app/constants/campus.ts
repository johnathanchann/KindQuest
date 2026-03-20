// Monash University Clayton Campus — geo-fenced locations
// Pilot campus: ~2km radius from campus center

export type CampusLocation = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: string;
  comfortTags: string[]; // used to filter by comfort preferences
};

export const MONASH_CLAYTON = {
  id: 'monash_clayton',
  name: 'Monash University — Clayton Campus',
  center: { lat: -37.9105, lng: 145.1362 },
  radiusKm: 2,
};

export const MONASH_LOCATIONS: CampusLocation[] = [
  // Libraries & Study Spaces
  {
    id: 'matheson',
    name: 'Matheson Library',
    lat: -37.9112,
    lng: 145.1340,
    type: 'library',
    comfortTags: ['quiet', 'indoor', 'study'],
  },
  {
    id: 'hargrave',
    name: 'Hargrave-Andrew Library',
    lat: -37.9095,
    lng: 145.1355,
    type: 'library',
    comfortTags: ['quiet', 'indoor', 'study'],
  },
  {
    id: 'learning_commons',
    name: 'Learning & Teaching Building',
    lat: -37.9108,
    lng: 145.1330,
    type: 'study_space',
    comfortTags: ['indoor', 'study', 'group_friendly'],
  },

  // Cafes
  {
    id: 'wholebean',
    name: 'Wholebean Cafe',
    lat: -37.9100,
    lng: 145.1350,
    type: 'cafe',
    comfortTags: ['indoor', 'casual', 'food'],
  },
  {
    id: 'campus_centre_cafe',
    name: 'Campus Centre Cafe',
    lat: -37.9115,
    lng: 145.1365,
    type: 'cafe',
    comfortTags: ['indoor', 'casual', 'food', 'busy'],
  },
  {
    id: 'nott_cafe',
    name: 'The Notting Hill Hotel (Cafe Section)',
    lat: -37.9080,
    lng: 145.1390,
    type: 'cafe',
    comfortTags: ['indoor', 'casual', 'food'],
  },

  // Outdoor / Green Spaces
  {
    id: 'campus_green',
    name: 'Campus Green',
    lat: -37.9110,
    lng: 145.1375,
    type: 'campus_green',
    comfortTags: ['outdoor', 'open', 'daylight'],
  },
  {
    id: 'jock_marshall',
    name: 'Jock Marshall Reserve',
    lat: -37.9135,
    lng: 145.1400,
    type: 'garden',
    comfortTags: ['outdoor', 'nature', 'quiet', 'daylight'],
  },

  // Landmarks
  {
    id: 'robert_blackwood',
    name: 'Robert Blackwood Hall',
    lat: -37.9120,
    lng: 145.1380,
    type: 'campus_landmark',
    comfortTags: ['outdoor', 'landmark', 'daylight'],
  },
  {
    id: 'sculpture_walk',
    name: 'Sculpture Walk',
    lat: -37.9105,
    lng: 145.1345,
    type: 'art_installation',
    comfortTags: ['outdoor', 'art', 'quiet', 'daylight'],
  },

  // Recreation
  {
    id: 'monash_sport',
    name: 'Monash Sport Recreation Centre',
    lat: -37.9145,
    lng: 145.1360,
    type: 'rec_center',
    comfortTags: ['indoor', 'active', 'group_friendly'],
  },

  // Common Rooms
  {
    id: 'msa_common',
    name: 'MSA Common Room (Campus Centre)',
    lat: -37.9113,
    lng: 145.1368,
    type: 'common_room',
    comfortTags: ['indoor', 'casual', 'group_friendly'],
  },
];
