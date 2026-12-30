export interface MinistryAppInfo {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  badges: string[];
  icon: string;
  /** Button colour, then text colour, for light and dark themes. */
  fill: [string, string];
  accent: [string, string];
  action: string;
  web: string;
  /** Colours behind the phone's own bars. */
  topBar: string;
  bottomBar: string;
}

export const MINISTRY_APPS: MinistryAppInfo[] = [
  {
    id: 'bible_maps',
    title: 'வேதாகம வரைபடம்',
    subtitle: 'Biblical Atlas & Archaeology',
    description:
      "Interactive Holy Land maps, Paul's missionary journeys, and ancient biblical cities with excavation findings and scripture links.",
    badges: ['Tamil & English', '100% Offline', 'Interactive GIS'],
    icon: 'biblical_atlas_icon',
    fill: ['#1e3a8a', '#2563eb'],
    accent: ['#1e3a8a', '#93c5fd'],
    action: 'Open Map',
    web: 'https://claude.ai/artifact/3zGFjCvPrGtYvJAv5wWdgW#home',
    topBar: '#16202b',
    bottomBar: '#15191c',
  },
  {
    id: 'silent_christian',
    title: 'The Silent Christian',
    subtitle: 'தனிமை & தியானம் (52-Week Track)',
    description:
      'A structured contemplative devotional journey. Daily silence prompts, guided reflection, worship songs, and complete bilingual Bible.',
    badges: ['52 Weeks Devotional', 'Songs & Silence', 'Tamil & KJV'],
    icon: 'silent_christian_icon',
    fill: ['#5b21b6', '#7c3aed'],
    accent: ['#5b21b6', '#c4b5fd'],
    action: 'Open Devotional',
    web: 'https://claude.ai/artifact/X27RHaNB8GycNz7ec8zkQe',
    topBar: '#f3f6f4',
    bottomBar: '#ffffff',
  },
  {
    id: 'kids_bible',
    title: "Kids' Bible Explorer",
    subtitle: 'சிறுவர் வேதாகம களஞ்சியம் (Ages 6–14)',
    description:
      'Engaging interactive Bible encyclopedia for children. A-Z Bible heroes, animated stories, interactive quizzes, games, and verse card maker.',
    badges: ['Bilingual (EN / தமிழ்)', '363 Quizzes & Games', 'Audio Read-Aloud'],
    icon: 'kids_bible_explorer_icon',
    fill: ['#0f766e', '#0d9488'],
    accent: ['#0f766e', '#5eead4'],
    action: 'Start Exploring',
    web: 'https://claude.ai/artifact/87bkpdLqxdLQAArWRws4nR',
    topBar: '#ffffff',
    bottomBar: '#ffffff',
  },
];
