import type { CosmosPlane, LOCATION_DOMAIN_VALUES } from '../../灯火阑珊/map-system';
import type { MortalMartialTier } from '../mortal-profile';
import type { OpportunityType, SchemaType, WorldEventImpact, WorldEventStage } from '../schema';

export type { CosmosPlane, MortalMartialTier };

export type LocationDomainValue = (typeof LOCATION_DOMAIN_VALUES)[number];

export type OpeningPathCategory = 'immortal' | 'mortal_martial' | 'pure_mortal';

export type FateRollMode = 'balanced' | 'sandbox';

export type AiDirectorMode = 'fast' | 'slow';

export type OpeningLocationType = '秘境' | '城镇' | '宗门' | '禁地' | '遗迹' | '地形';

export type OpeningLayer = '天层' | '地层' | '下层';

export interface OpeningNeighborNodeSpec {
  name: string;
  layer: OpeningLayer;
  danger: number;
  locationType: OpeningLocationType;
  desc: string;
  special: string;
  resources: string[];
}

export interface OpeningBirthplaceSpec {
  id: string;
  name: string;
  shortName: string;
  plane: CosmosPlane;
  domain: LocationDomainValue;
  poiId: string;
  category: 'sect' | 'mortal_realm' | 'martial_hall' | 'cross_plane' | 'landmark';
  layer: OpeningLayer;
  danger: number;
  locationType: OpeningLocationType;
  sceneTitle: string;
  sceneDesc: string;
  environmentDesc: string;
  resources: string[];
  neighbors: [OpeningNeighborNodeSpec, OpeningNeighborNodeSpec];
  factionName?: string;
  recommendedHeroines: string[];
  supportsMortal: boolean;
  summary: string;
}

export type OpeningIdentityGroup = 'sect_thirty' | 'mortal_polity' | 'martial_order' | 'cross_plane_native';

export interface OpeningIdentitySpec {
  id: string;
  name: string;
  group: OpeningIdentityGroup;
  camp: '正' | '魔' | '中' | '俗';
  sectName: string;
  originTitle: string;
  defaultBirthplaceId: string;
  poiId: string;
  plane: CosmosPlane;
  domain: LocationDomainValue;
  allowedPaths: OpeningPathCategory[];
  reputationValue: number;
  reputationLabel?: string;
  initialStones: {
    下品灵石: number;
    中品灵石?: number;
    上品灵石?: number;
    极品灵石?: number;
  };
  summary: string;
  archiveHook: string;
}

export interface OpeningStarterSkillSpec {
  名称: string;
  描述: string;
  类型: '功法' | '神通' | '秘术';
  品阶: '凡' | '黄' | '玄' | '地' | '天';
  熟练度: '入门' | '熟练' | '精通';
}

export interface OpeningImmortalRootSpec {
  id: string;
  name: string;
  grade: '杂' | '双' | '单' | '异' | '天';
  spiritRoot: string;
  physique: string;
  technique: string;
  weapon: string;
  starterSkill: OpeningStarterSkillSpec;
  fateWeight: number;
  summary: string;
}

export interface OpeningRealmTierSpec {
  id: string;
  label: string;
  level: number;
  cultivation: number;
  age: number;
  fateWeight: number;
  pathCategory: OpeningPathCategory;
  martialTier?: MortalMartialTier;
  martialStage?: string;
  summary: string;
}

export interface OpeningMartialPathSpec {
  id: string;
  name: string;
  styleLabel: string;
  tier: MortalMartialTier;
  spiritRoot: string;
  physiqueBase: string;
  physique: string;
  foundationDesc: string;
  technique: string;
  weapon: string;
  starterSkill: OpeningStarterSkillSpec;
  costNote: string;
  fateWeight: number;
  summary: string;
}

export interface OpeningTraitSpec {
  id: string;
  name: string;
  kind: 'dao_seed' | 'dao_scar';
  suitablePaths: OpeningPathCategory[];
  fateWeight: number;
  summary: string;
  narrativeHook: string;
  burdenPatch?: Partial<{
    真元: string;
    神识: string;
    肉身: string;
  }>;
  stoneDelta?: number;
}

export interface OpeningKarmicRelicSpec {
  id: string;
  name: string;
  container: '法宝' | '背包' | '杂物袋';
  rank: string;
  appearance: string;
  anomaly: string;
  secretHook: string;
  suitablePaths: OpeningPathCategory[];
  fateWeight: number;
}

export interface OpeningStormEyeSpec {
  id: string;
  name: string;
  eventId: string;
  plane: CosmosPlane;
  domain: LocationDomainValue;
  poiId: string;
  locationLabel: string;
  stage: Extract<WorldEventStage, '征兆' | '发展' | '可介入'>;
  impact: WorldEventImpact;
  summary: string;
  recentChange: string;
  visibleEffects: string[];
  questGoalHint: string;
}

export type OpeningHeroineCutId =
  | 'debt_of_life'
  | 'shared_secret'
  | 'mistaken_foe'
  | 'transactional_pact'
  | 'same_roof'
  | 'rainy_shelter'
  | 'karmic_token'
  | 'destined_stranger';

export interface OpeningHeroineCutSpec {
  id: OpeningHeroineCutId;
  label: string;
  relation: string;
  favor: number;
  mood: string;
  attitudeTemplate: string;
  demandTemplate: string;
  tabooTemplate: string;
  promiseTemplate: string;
  mortalFriendly: boolean;
}

export interface OpeningHeroineLinkSpec {
  name: string;
  title: string;
  realmLabel: string;
  homePlane: CosmosPlane;
  homeDomain: LocationDomainValue;
  homePoiId: string;
  affiliation: string;
  mortalHint: string;
  defaultCutId: OpeningHeroineCutId;
  imgCode: string;
  backTextTemplate: string;
  summary: string;
}

export interface OpeningScenarioPresetSpec {
  id: string;
  name: string;
  tagline: string;
  summary: string;
  plane: CosmosPlane;
  birthplaceId: string;
  identityId: string;
  pathCategory: OpeningPathCategory;
  realmTierId: string;
  immortalRootId: string;
  martialPathId: string;
  daoSeedIds: string[];
  daoScarIds: string[];
  relicId: string;
  stormEyeId: string;
  heroineName: string | null;
  heroineCutId: OpeningHeroineCutId;
  clock: {
    纪元: string;
    年份: number;
    月份: number;
    日期: number;
    时辰: string;
  };
  wishNote: string;
}

export interface FateSlotLocks {
  birthplace?: boolean;
  identity?: boolean;
  path?: boolean;
  traits?: boolean;
  relic?: boolean;
  stormEye?: boolean;
  heroine?: boolean;
}

export interface OpeningClockSpec {
  纪元: string;
  年份: number;
  月份: number;
  日期: number;
  时辰: string;
}

export interface OpeningDraft {
  protagonistName: string;
  age: number;
  mode: FateRollMode;
  plane: CosmosPlane;
  birthplaceId: string;
  customPoiId?: string;
  customLocationName?: string;
  identityId: string;
  pathCategory: OpeningPathCategory;
  realmTierId: string;
  immortalRootId: string;
  martialPathId: string;
  customSpiritRoot?: string;
  customPhysique?: string;
  customTechnique?: string;
  customWeapon?: string;
  daoSeedIds: string[];
  daoScarIds: string[];
  relicId: string | null;
  stormEyeId: string | null;
  heroineName: string | null;
  heroineCutId: OpeningHeroineCutId;
  clock: OpeningClockSpec;
  wishNote: string;
  presetId?: string | null;
}

export interface FateBalanceAssessment {
  score: number;
  label: string;
  warnings: string[];
}

export interface OpeningPitchCard {
  id: string;
  title: string;
  omenTag: string;
  hook: string;
  tone: string;
  focusHint: string;
}

export interface OpeningVisualCardSpec {
  name: string;
  img_code: string;
  back_img_code?: string;
  back_text: string;
}

export interface OpeningOpportunityDraft {
  标题?: string;
  行动: string;
  类型: OpportunityType;
  叙事类型?: '平淡延续' | '当前行动' | '事件行动' | '回应事件' | '场景大纲' | '时间推进';
  事件性质?: '无事件' | '选中后成立' | '回应已发生事件';
  关联事件ID?: string;
  关联任务ID?: string;
  提示?: string;
}

export interface SynthesizedOpeningResult {
  statData: SchemaType;
  initvarObject: Record<string, unknown>;
  initvarYaml: string;
  updateVariableBlock: string;
  archiveText: string;
  visualCards: OpeningVisualCardSpec[];
  visualCardsBlock: string;
  resolvedBirthplace: OpeningBirthplaceSpec;
  resolvedIdentity: OpeningIdentitySpec;
  resolvedHeroine: OpeningHeroineLinkSpec | null;
  resolvedStormEye: OpeningStormEyeSpec | null;
  resolvedRelic: OpeningKarmicRelicSpec | null;
}

export interface ComposedOpeningOutput {
  mode: AiDirectorMode;
  narrative: string;
  situation: string;
  opportunities: OpeningOpportunityDraft[];
  visualCards: OpeningVisualCardSpec[];
  usedFallback: boolean;
  rawResponse?: string;
}
