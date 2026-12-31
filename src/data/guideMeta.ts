import type { CutoffGateDef, ViewId } from '../types/guide';

export const GUIDE_SLUG = 'ff-resonance';
export const GUIDE_TITLE = 'Final Fantasy Resonance';
export const GUIDE_SUBTITLE = 'Crystal Resonance Atlas';
export const STORAGE_KEY = 'ffResonanceGuide.state.v2';
export const THEME_STORAGE_KEY = 'ffResonanceGuide.theme';
export const COMPANION_KEY = 'ff-guides:companion:ff-resonance';
export const HUB_URL = 'https://appl3tree.github.io/FF-Guides/';

export const NAV_VIEWS: { id: ViewId; label: string; shortLabel: string; description: string }[] = [
  {
    id: 'walkthrough',
    label: 'Walkthrough',
    shortLabel: 'Story',
    description: 'Prologue through Chapter 8 & Postgame with inline boss guides, shops, and cutoff checks',
  },
  {
    id: 'visions-party',
    label: 'Party, Visions & Espers',
    shortLabel: 'Visions',
    description: 'All 8 heroes, 26 Visions, 9 Espers, Awakening tiers, and Mechabo upgrades',
  },
  {
    id: 'quests-world',
    label: 'Quests, Shards & Radar',
    shortLabel: 'Quests',
    description: 'All 33 Sub Quests, 15 Cave Masters, 99 Tablet Shards, Radar caches, Magic Pots & minigames',
  },
  {
    id: 'arms-gear',
    label: 'Legendary Arms & Shops',
    shortLabel: 'Gear',
    description: 'Twelve Legendary Arms, 8 Adamantite Forge weapons, best armor/accessories & rotating shops',
  },
  {
    id: 'bestiary',
    label: 'Bosses, Foes & Farming',
    shortLabel: 'Foes',
    description: 'Searchable boss & rare-enemy reference plus EXP, Gil, MRP, and 400-Resonance farming',
  },
  {
    id: 'trophies',
    label: 'Trophies & Backup',
    shortLabel: 'Trophies',
    description: 'All 40 trophies/achievements, platform details, patch notes, scratchpad & backup files',
  },
];

export const CUTOFF_GATES: CutoffGateDef[] = [
  {
    id: 'gate-ch1-burning-castle',
    label: 'Ch. 1 Burning Grandshelt Castle (2 One-Time Chests)',
    chapter: 'Chapter 1',
    stopId: 'wt-02-ch1a-grandshelt-mitra',
    severity: 'permanent',
    summary:
      'Open the Antidote Herb ×4 and Flame Scroll I ×2 chests (and grab Black Garb safely) before finishing the throne room event.',
    requiredIds: ['wt-02-ch1a-grandshelt-mitra'],
  },
  {
    id: 'gate-ch3-old-town',
    label: 'Ch. 3 Old Town, Olderion (3 Permanent Chests)',
    chapter: 'Chapter 3',
    stopId: 'wt-07-ch3a-olderion-old-town',
    severity: 'permanent',
    summary:
      'Old Town closes forever after beating Water Dragon. Grab Ether, Mist Hi-Potion, and Lightning Scroll I ×3 before the boss.',
    requiredIds: ['wt-07-ch3a-olderion-old-town'],
  },
  {
    id: 'gate-ch5-airship-shop',
    label: 'Ch. 5 Airship Rotating Shop (7 Exclusive Pieces — 99,000 Gil)',
    chapter: 'Chapter 5',
    stopId: 'wt-12-ch5b-ruins-library-tower',
    severity: 'permanent',
    summary:
      'Before flying to Gronoa (and before climbing Tower of Mysidia where an unwarned lock-in traps you until Tellus falls), buy the 7 Chapter 5 Airship-exclusive weapons/armors if going for True 100% item completion.',
    requiredIds: ['col-airship-ch5'],
  },
  {
    id: 'gate-ch6-airship-shop',
    label: 'Ch. 6 Airship Rotating Shop (11 Exclusive Pieces — 318,000 Gil)',
    chapter: 'Chapter 6',
    stopId: 'wt-14-ch6b-miasma-sanctissimus',
    severity: 'permanent',
    summary:
      'Buy all 11 Chapter 6 Airship weapons and armors before advancing to the Chapter 7 objective — prior Airship stock never returns.',
    requiredIds: ['col-airship-ch6'],
  },
  {
    id: 'gate-ch7-airship-shop',
    label: 'Ch. 7 Airship Rotating Shop (11 Exclusive Pieces — 420,000 Gil)',
    chapter: 'Chapter 7',
    stopId: 'wt-16-ch7b-wandering-lands',
    severity: 'permanent',
    summary:
      'Buy all 11 Chapter 7 Airship weapons and armors before heading to the Chapter 8 tower. Chapter 8 Airship stock stays open forever.',
    requiredIds: ['col-airship-ch7'],
  },
  {
    id: 'gate-ch8-final-portal',
    label: 'Ch. 8 Final Portal (Point of No Return → Cleared Save)',
    chapter: 'Chapter 8',
    stopId: 'wt-17-ch8-crystal-tower',
    severity: 'lock-in',
    summary:
      'Entering the white portal commits you to the ending gauntlet. Save Cleared Game Data after the credits to return right before the portal with full free-roam and postgame unlocked.',
    requiredIds: ['wt-17-ch8-crystal-tower'],
  },
];

export const PLATFORM_EDITIONS = [
  {
    platform: 'PlayStation 5',
    achievements: '40 Trophies (1 Platinum, 4 Gold, 7 Silver, 28 Bronze)',
    performance: '~1440p internal, 4K UI, locked 60 fps',
    notes: 'Full physical disc and digital editions. Demo save transfers and auto-pops Chapter 1 trophies.',
  },
  {
    platform: 'Xbox Series X|S & Windows',
    achievements: '40 Achievements / 1,000G (includes Ultimate Fantasy at 100G)',
    performance: 'Series X: ~1440p/60 fps with 4K UI · Series S: 720p/60 fps (softer UI)',
    notes: 'Digital only; supports Xbox Play Anywhere cross-save between console and Windows PC.',
  },
  {
    platform: 'PC (Steam)',
    achievements: '40 Achievements (matches PS5 list)',
    performance: 'Custom resolution and frame rate; no native ultrawide support',
    notes: 'Requires ~15 GB storage; full controller support and Steam Cloud. Digital Deluxe Upgrade sold separately.',
  },
  {
    platform: 'Nintendo Switch 2',
    achievements: 'No platform trophy system',
    performance: '~1440p internal, high-res UI, 60 fps (slight weather dips)',
    notes: 'Physical edition uses a Game-Key Card (~12–13 GB download required). No upgrade path or save transfer from Switch 1.',
  },
  {
    platform: 'Nintendo Switch',
    achievements: 'No platform trophy system',
    performance: '30 fps cap (reported for the Switch 1 release; native resolution not published) · Portable and docked play (~8.6 GB digital)',
    notes: 'Standard physical cartridge (no mandatory download). Cannot upgrade or transfer saves to Switch 2.',
  },
];

export const PATCH_V102_NOTE = {
  title: 'Update v1.0.2.0 (December 10, 2026) — Important Fixes',
  points: [
    'Fixed the early Colosseum reward bug where backing out of an uncleared Colosseum fight and winning an outside battle could mark the fight done without giving its first-time Adamantite or Ancient item.',
    'If you played before updating and missed a Colosseum first-time reward, inspect the shining spot in front of the Colosseum reception desk to reclaim it.',
    'Added a 3D Resonance Movie Skip toggle under Options → Gameplay → 3D Resonance Movies → Skip — turn this on when farming 400 Resonances.',
  ],
};
