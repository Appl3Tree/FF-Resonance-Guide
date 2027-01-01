export type ThemeMode = 'dark' | 'light';
export type PlatformMode = 'ps5-steam-xbox' | 'switch-complete';
export type GuideMode = 'story' | 'platinum' | 'true100';

export type ViewId =
  | 'walkthrough'
  | 'visions-party'
  | 'quests-world'
  | 'arms-gear'
  | 'bestiary'
  | 'trophies';

export type TrackableCategory =
  | 'walkthrough'
  | 'vision'
  | 'esper'
  | 'boss-arm'
  | 'collectible'
  | 'trophy';

export type TagScope =
  | 'base-story'
  | 'permanent-missable'
  | 'postgame'
  | 'trophy'
  | 'optional-mastery';

export interface TrackableItem {
  id: string;
  label: string;
  category: TrackableCategory;
  chapter: string;
  tags: TagScope[];
  view: ViewId;
  stopId?: string;
}

export interface GuidePreferences {
  theme: ThemeMode;
  platformMode: PlatformMode;
  guideMode: GuideMode;
  spoilerSafe: boolean;
}

export interface GuideStateV2 {
  schemaVersion: 2;
  checked: Record<string, boolean>;
  preferences: GuidePreferences;
  notes: string;
  lastVisitedStopId?: string;
  updatedAt: number;
}

export type SyncStatus =
  | 'local-only'
  | 'idle'
  | 'loading'
  | 'syncing'
  | 'synced'
  | 'conflict'
  | 'error';

export interface SyncConflict {
  local: GuideStateV2;
  cloud: GuideStateV2;
  onlyLocalIds: string[];
  onlyCloudIds: string[];
}

export interface CutoffGateDef {
  id: string;
  label: string;
  chapter: string;
  stopId: string;
  severity: 'permanent' | 'lock-in';
  summary: string;
  requiredIds: string[];
}

export interface InlineBossBrief {
  name: string;
  level: string;
  hp?: string;
  stagger?: string;
  weaknesses: string;
  resists?: string;
  dropsOrSteal?: string;
  tactics: string;
}

export interface InlineShopEntry {
  item: string;
  price: string;
  note?: string;
  missableChapter?: boolean;
}

export interface InlineShopGroup {
  shopName: string;
  location: string;
  warning?: string;
  items: InlineShopEntry[];
}

export interface StatChoiceCard {
  hero: string;
  location: string;
  options: string[];
  recommendation: string;
}

export interface MechanicIntro {
  title: string;
  summary: string;
}

export interface WalkthroughStop {
  id: string;
  order: number;
  chapter: string;
  chapterNumber: number;
  region: string;
  title: string;
  recommendedLevel: string;
  trackableId: string;
  hasPermanentCutoff?: boolean;
  cutoffTitle?: string;
  cutoffDetail?: string;
  cutoffChecklistIds?: string[];
  newMechanics?: MechanicIntro[];
  objectives: string[];
  tips: string[];
  statChoice?: StatChoiceCard;
  inlineBosses: InlineBossBrief[];
  inlineShops?: InlineShopGroup[];
  relatedTrackableIds: string[];
}

export interface HeroEntry {
  id: string;
  name: string;
  joinChapter: string;
  role: string;
  weaponType: string;
  armorTypes: string;
  elementFocus: string;
  limitBursts: string;
  uniqueMechanics: string;
  statChoiceTip: string;
  substoryTitle: string;
  substoryReward: string;
  substoryTrackableId: string;
}

export interface VisionEntry {
  id: string;
  trackableId: string;
  name: string;
  origin: string;
  role: string;
  unlockChapter: string;
  method: string;
  location: string;
  kitHighlights: string;
  resonanceName: string;
  resonanceEffect: string;
  spiritNote: string;
}

export interface EsperEntry {
  id: string;
  trackableId: string;
  name: string;
  unlockChapter: string;
  location: string;
  trialLevel: string;
  trialHp?: string;
  weakness: string;
  roleNote: string;
}

export interface MechaboUpgradeStep {
  questName: string;
  chapter: string;
  requirements: string;
  reward: string;
}

export interface SubQuestEntry {
  id: string;
  number: number;
  name: string;
  chapter: string;
  category: 'party' | 'vision' | 'mechabo' | 'esper' | 'minigame' | 'side';
  giver: string;
  objective: string;
  rewards: string;
  trackableId?: string;
}

export interface CaveMasterEntry {
  id: string;
  trackableId: string;
  name: string;
  region: string;
  chapter: string;
  level: number;
  hp: string;
  weakness: string;
  resists?: string;
  drop: string;
  reward: string;
}

export interface RadarTreasureEntry {
  number: number;
  tier: 'Magi-tenna (Ch. 6)' | 'Resonance Stone (Ch. 7)' | 'High-Power Generator (Ch. 8)';
  reward: string;
  location: string;
}

export interface MerchantShipEntry {
  id: string;
  trackableId: string;
  number: number;
  chapter: string;
  item: string;
  price: string;
  route: string;
}

export interface MagicPotEntry {
  name: string;
  level: number;
  requestedItem: string;
  dungeons: string;
  rareDrop: string;
}

export interface LegendaryArmEntry {
  id: string;
  trackableId: string;
  hero: string;
  ancientItem: string;
  ancientSource: string;
  guardian: string;
  lv50Hp: string;
  lv75Hp: string;
  restoredForm: string;
  ultimatePlusForm: string;
}

export interface AdamantiteSourceEntry {
  id: string;
  trackableId: string;
  number: number;
  chapter: string;
  source: string;
  forgedWeapon: string;
  hero: string;
  weaponStats: string;
}

export interface BestiaryEntry {
  id: string;
  name: string;
  category: 'story' | 'esper' | 'cave-master' | 'guardian' | 'colosseum' | 'superboss' | 'farming';
  chapter: string;
  location: string;
  level: string;
  hp?: string;
  stagger?: string;
  species: string;
  weaknesses: string;
  resists: string;
  dropsAndSteals: string;
  tactics: string;
}

export interface FarmingTarget {
  goal: 'EXP' | 'Gil' | 'MRP' | 'Resonance';
  chapter: string;
  target: string;
  location: string;
  yieldNote: string;
  setup: string;
}

export interface TrophyEntry {
  id: string;
  trackableId: string;
  number: number;
  title: string;
  tier: 'Platinum' | 'Gold' | 'Silver' | 'Bronze';
  xboxG: number;
  hidden: boolean;
  earliestChapter: string;
  description: string;
  guideTip: string;
}

export type FullBestiaryRegion =
  | 'Grandshelt'
  | 'Dirnado'
  | 'Olderion'
  | 'Zoldaad'
  | 'Mysidia & Airship'
  | 'Gronoa'
  | 'Pharm'
  | 'Final Dungeon'
  | 'Chamber of Arms'
  | 'Colosseum'
  | 'Ardra & Postgame';

export interface FullBestiaryForm {
  label: string;
  lv: number;
  hp: string;
  weaknesses: string;
  resists: string;
  exp: string;
  gil: string;
  drop: string;
  steal: string;
  locations: readonly string[];
  note?: string;
}

export interface FullBestiaryEntry {
  id: string;
  name: string;
  kind: 'enemy' | 'boss';
  species: string;
  levelMin: number;
  levelMax: number;
  levelDisplay: string;
  hpDisplay: string;
  weaknesses: string;
  resists: string;
  locations: readonly string[];
  regions: readonly FullBestiaryRegion[];
  hasSteal: boolean;
  hasDrop: boolean;
  forms: readonly FullBestiaryForm[];
}

export type StealDropCategory =
  | 'Equipment & Accessories'
  | 'Magicite, Keys & Valuables'
  | 'Scrolls & Battle Tools'
  | 'Recovery & MP Items';

export interface StealDropSource {
  enemyId: string;
  enemyName: string;
  enemyKind: 'enemy' | 'boss';
  enemyLevel: string;
  method: 'steal' | 'drop';
  rateNote: string;
  locations: readonly string[];
}

export interface StealDropIndexEntry {
  id: string;
  item: string;
  category: StealDropCategory;
  sources: readonly StealDropSource[];
}

export interface StopEncounterAreaSpec {
  area: string;
  isOverworld?: boolean;
  minLevel?: number;
  maxLevel?: number;
}

export interface StopEncounterEnemyRow {
  enemyId: string;
  name: string;
  kind: 'enemy' | 'boss';
  species: string;
  formLabel: string;
  lv: number;
  hp: string;
  weaknesses: string;
  resists: string;
  drop: string;
  steal: string;
  note?: string;
}

export interface StopEncounterGroup {
  area: string;
  isOverworld: boolean;
  enemies: StopEncounterEnemyRow[];
}

export type BestiarySubTab = 'curated' | 'catalog' | 'loot';

export interface SearchDocument {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  view: ViewId;
  stopId?: string;
  query?: string;
  bestiaryTab?: BestiarySubTab;
  badge: string;
}
