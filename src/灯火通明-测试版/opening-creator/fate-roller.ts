import { resolveMortalMartialProfile } from '../mortal-profile';
import type { SchemaType } from '../schema';
import {
  OPENING_BIRTHPLACES,
  OPENING_DAO_SCARS,
  OPENING_DAO_SEEDS,
  OPENING_HEROINE_CUTS,
  OPENING_HEROINE_LINKS,
  OPENING_IDENTITIES,
  OPENING_IMMORTAL_ROOTS,
  OPENING_KARMIC_RELICS,
  OPENING_MARTIAL_PATHS,
  OPENING_REALM_TIERS,
  OPENING_SCENARIO_PRESETS,
  OPENING_STORM_EYES,
  findBirthplaceById,
  findIdentityById,
  getIdentitiesForBirthplace,
} from './catalog-data';
import type {
  FateBalanceAssessment,
  FateRollMode,
  FateSlotLocks,
  OpeningClockSpec,
  OpeningDraft,
  OpeningHeroineCutId,
  OpeningPathCategory,
  OpeningRealmTierSpec,
  OpeningTraitSpec,
} from './types';

const DEFAULT_CLOCK: OpeningClockSpec = {
  纪元: '盛法时代',
  年份: 1,
  月份: 3,
  日期: 15,
  时辰: '辰时',
};

function pickOne<T>(items: readonly T[], rng: () => number): T | undefined {
  if (!items.length) return undefined;
  const raw = rng();
  const normalized = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
  return items[Math.floor(normalized * items.length)];
}

function pickUnique<T>(items: readonly T[], count: number, rng: () => number): T[] {
  const pool = [...items];
  const picked: T[] = [];
  const limit = Math.min(Math.max(0, count), pool.length);
  for (let index = 0; index < limit; index += 1) {
    const raw = rng();
    const normalized = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
    const pickedIndex = Math.floor(normalized * pool.length);
    const [selected] = pool.splice(pickedIndex, 1);
    if (selected !== undefined) picked.push(selected);
  }
  return picked;
}

function findRealmTierById(id: string): OpeningRealmTierSpec | undefined {
  return OPENING_REALM_TIERS.find(tier => tier.id === id);
}

function pickRealmTierForPath(pathCategory: OpeningPathCategory, rng: () => number): OpeningRealmTierSpec | undefined {
  const matching = OPENING_REALM_TIERS.filter(tier => {
    if (tier.pathCategory !== pathCategory) return false;
    return pathCategory === 'immortal' ? tier.level > 0 : tier.level === 0;
  });
  return pickOne(matching.length ? matching : OPENING_REALM_TIERS, rng);
}

function normalizeTraitWeight(trait: OpeningTraitSpec): number {
  if (trait.kind === 'dao_scar') {
    return trait.fateWeight > 0 ? -trait.fateWeight : trait.fateWeight;
  }
  return trait.fateWeight < 0 ? Math.abs(trait.fateWeight) : trait.fateWeight;
}

export function applyScenarioPreset(presetId: string, currentDraft?: Partial<OpeningDraft>): OpeningDraft {
  const preset = OPENING_SCENARIO_PRESETS.find(item => item.id === presetId) ?? OPENING_SCENARIO_PRESETS[0];
  if (!preset) {
    return buildFallbackDefaultDraft(currentDraft?.protagonistName);
  }

  const tier = findRealmTierById(preset.realmTierId);
  const birthplace = findBirthplaceById(preset.birthplaceId) ?? OPENING_BIRTHPLACES[0];
  const protagonistName = String(currentDraft?.protagonistName ?? '').trim() || '{{user}}';

  return {
    protagonistName,
    age: tier?.age ?? currentDraft?.age ?? 18,
    mode: currentDraft?.mode ?? 'balanced',
    plane: birthplace?.plane ?? preset.plane,
    birthplaceId: birthplace?.id ?? preset.birthplaceId,
    identityId: preset.identityId,
    pathCategory: preset.pathCategory,
    realmTierId: preset.realmTierId,
    immortalRootId: preset.immortalRootId,
    martialPathId: preset.martialPathId,
    daoSeedIds: [...preset.daoSeedIds],
    daoScarIds: [...preset.daoScarIds],
    relicId: preset.relicId || null,
    stormEyeId: preset.stormEyeId || null,
    heroineName: preset.heroineName,
    heroineCutId: preset.heroineCutId,
    clock: { ...preset.clock },
    wishNote: preset.wishNote,
    presetId: preset.id,
  };
}

function buildFallbackDefaultDraft(protagonistName?: string): OpeningDraft {
  const birthplace = OPENING_BIRTHPLACES[0];
  const identity =
    (birthplace ? getIdentitiesForBirthplace(birthplace.id, birthplace.poiId)[0] : undefined) ?? OPENING_IDENTITIES[0];
  const pathCategory: OpeningPathCategory = identity?.allowedPaths[0] ?? 'immortal';
  const realmTier =
    OPENING_REALM_TIERS.find(item => item.pathCategory === pathCategory) ?? OPENING_REALM_TIERS[0];
  const immortalRoot = OPENING_IMMORTAL_ROOTS[0];
  const martialPath = OPENING_MARTIAL_PATHS[0];
  const firstSeed = OPENING_DAO_SEEDS[0];
  const firstScar = OPENING_DAO_SCARS[0];
  const firstRelic = OPENING_KARMIC_RELICS[0];
  const firstStorm = OPENING_STORM_EYES[0];
  const firstHeroine = OPENING_HEROINE_LINKS[0];
  const defaultCut: OpeningHeroineCutId = firstHeroine?.defaultCutId ?? OPENING_HEROINE_CUTS[0]?.id ?? 'destined_stranger';

  return {
    protagonistName: String(protagonistName ?? '').trim() || '{{user}}',
    age: realmTier?.age ?? 18,
    mode: 'balanced',
    plane: birthplace?.plane ?? 'surface',
    birthplaceId: birthplace?.id ?? '',
    identityId: identity?.id ?? '',
    pathCategory,
    realmTierId: realmTier?.id ?? '',
    immortalRootId: immortalRoot?.id ?? '',
    martialPathId: martialPath?.id ?? '',
    daoSeedIds: firstSeed ? [firstSeed.id] : [],
    daoScarIds: firstScar ? [firstScar.id] : [],
    relicId: firstRelic?.id ?? null,
    stormEyeId: firstStorm?.id ?? null,
    heroineName: firstHeroine?.name ?? null,
    heroineCutId: defaultCut,
    clock: { ...DEFAULT_CLOCK },
    wishNote: '',
    presetId: null,
  };
}

export function createDefaultOpeningDraft(): OpeningDraft {
  if (OPENING_SCENARIO_PRESETS.length > 0) {
    return applyScenarioPreset(OPENING_SCENARIO_PRESETS[0].id);
  }
  return buildFallbackDefaultDraft();
}

export function createDraftFromCurrentState(state?: Partial<SchemaType> | null): OpeningDraft {
  const base = createDefaultOpeningDraft();
  if (!state) return base;

  const protagonist = state.本尊;
  if (protagonist) {
    const name = String(protagonist.身份?.姓名 ?? '').trim();
    if (name && name !== '无名氏') base.protagonistName = name;
    if (Number.isFinite(Number(protagonist.已活岁月)) && Number(protagonist.已活岁月) > 0) {
      base.age = Math.floor(Number(protagonist.已活岁月));
    }

    const level = Number(protagonist.等级 ?? 1);
    if (level === 0) {
      const mortal = resolveMortalMartialProfile({
        等级: 0,
        修为: protagonist.修为,
        灵根: protagonist.灵根,
        体质: protagonist.体质,
        功法: protagonist.功法,
        根基描述: protagonist.修炼状态?.根基描述,
        神通列表: protagonist.神通列表,
      });
      base.pathCategory = mortal.isMartial ? 'mortal_martial' : 'pure_mortal';
      const matchedMartial = OPENING_MARTIAL_PATHS.find(item => item.tier === mortal.tier);
      if (matchedMartial) base.martialPathId = matchedMartial.id;
      const matchedTier =
        OPENING_REALM_TIERS.find(
          item => item.pathCategory === base.pathCategory && (!mortal.isMartial || item.martialTier === mortal.tier),
        ) ?? OPENING_REALM_TIERS.find(item => item.pathCategory === base.pathCategory);
      if (matchedTier) base.realmTierId = matchedTier.id;
    } else {
      base.pathCategory = 'immortal';
      const immortalTiers = OPENING_REALM_TIERS.filter(item => item.pathCategory === 'immortal' && item.level > 0);
      const nearestTier = immortalTiers.sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level))[0];
      if (nearestTier) base.realmTierId = nearestTier.id;
      const matchedRoot = OPENING_IMMORTAL_ROOTS.find(
        item => item.spiritRoot === protagonist.灵根 || item.name === protagonist.灵根,
      );
      if (matchedRoot) base.immortalRootId = matchedRoot.id;
      else if (protagonist.灵根) base.customSpiritRoot = protagonist.灵根;
    }

    if (protagonist.体质 && protagonist.体质 !== '凡体') base.customPhysique = protagonist.体质;
    if (protagonist.功法 && protagonist.功法 !== '无') base.customTechnique = protagonist.功法;
    if (protagonist.本命兵器 && protagonist.本命兵器 !== '无') base.customWeapon = protagonist.本命兵器;

    const currentRegion = String(protagonist.行踪?.当前区域 ?? '').trim();
    if (currentRegion && currentRegion !== '未知之地') {
      const matchedBirthplace = OPENING_BIRTHPLACES.find(
        item =>
          item.name === currentRegion ||
          item.shortName === currentRegion ||
          item.sceneTitle === currentRegion ||
          currentRegion.includes(item.shortName),
      );
      if (matchedBirthplace) {
        base.birthplaceId = matchedBirthplace.id;
        base.plane = matchedBirthplace.plane;
      } else {
        base.customLocationName = currentRegion;
      }
    }

    const sect = String(protagonist.身份?.宗门 ?? '').trim();
    const origin = String(protagonist.身份?.出身 ?? '').trim();
    const matchedIdentity = OPENING_IDENTITIES.find(
      item =>
        (sect && (item.sectName === sect || item.name.includes(sect))) ||
        (origin && (item.originTitle === origin || item.name.includes(origin))),
    );
    if (matchedIdentity) base.identityId = matchedIdentity.id;
  }

  if (state.世界时钟) {
    base.clock = {
      纪元: String(state.世界时钟.纪元 || base.clock.纪元),
      年份: Number(state.世界时钟.年份 || base.clock.年份),
      月份: Number(state.世界时钟.月份 || base.clock.月份),
      日期: Number(state.世界时钟.日期 || base.clock.日期),
      时辰: String(state.世界时钟.时辰 || base.clock.时辰),
    };
  }

  const companionEntries = Object.entries(state.红颜 ?? {});
  if (companionEntries.length > 0) {
    const matchedEntry = companionEntries.find(([name]) => OPENING_HEROINE_LINKS.some(link => link.name === name));
    if (matchedEntry) {
      const [heroineName, companion] = matchedEntry;
      base.heroineName = heroineName;
      const relationText = String(companion?.关系 ?? '');
      const matchedCut = OPENING_HEROINE_CUTS.find(
        cut => relationText.includes(cut.label) || relationText.includes(cut.relation),
      );
      if (matchedCut) base.heroineCutId = matchedCut.id;
    }
  }

  const activeEvents = Object.keys(state.世界图志 ?? {});
  const matchedStorm = OPENING_STORM_EYES.find(storm => activeEvents.includes(storm.eventId) || activeEvents.includes(storm.name));
  if (matchedStorm) base.stormEyeId = matchedStorm.id;

  base.presetId = null;
  return base;
}

export function rollOpeningFate(
  currentDraft: OpeningDraft,
  options?: { mode?: FateRollMode; locks?: FateSlotLocks; rng?: () => number },
): OpeningDraft {
  const rng = options?.rng ?? Math.random;
  const mode: FateRollMode = options?.mode ?? currentDraft.mode ?? 'balanced';
  const locks: FateSlotLocks = options?.locks ?? {};
  const next: OpeningDraft = {
    ...currentDraft,
    mode,
    daoSeedIds: [...currentDraft.daoSeedIds],
    daoScarIds: [...currentDraft.daoScarIds],
    clock: { ...currentDraft.clock },
    presetId: null,
  };

  let birthplace = findBirthplaceById(next.birthplaceId) ?? OPENING_BIRTHPLACES[0];
  if (!locks.birthplace) {
    const birthplacePool =
      mode === 'balanced' && locks.path && next.pathCategory !== 'immortal'
        ? OPENING_BIRTHPLACES.filter(item => item.supportsMortal)
        : OPENING_BIRTHPLACES;
    birthplace = pickOne(birthplacePool.length ? birthplacePool : OPENING_BIRTHPLACES, rng) ?? birthplace;
    if (birthplace) {
      next.birthplaceId = birthplace.id;
      next.plane = birthplace.plane;
      delete next.customPoiId;
      delete next.customLocationName;
    }
  }

  let identity = findIdentityById(next.identityId) ?? OPENING_IDENTITIES[0];
  if (!locks.identity) {
    let identityPool =
      mode === 'sandbox'
        ? OPENING_IDENTITIES
        : birthplace
          ? getIdentitiesForBirthplace(birthplace.id, birthplace.poiId)
          : OPENING_IDENTITIES;
    if (mode === 'balanced' && !identityPool.length && birthplace) {
      identityPool = OPENING_IDENTITIES.filter(item => item.plane === birthplace.plane);
    }
    if (mode === 'balanced' && locks.path) {
      const pathMatched = identityPool.filter(item => item.allowedPaths.includes(next.pathCategory));
      if (pathMatched.length) identityPool = pathMatched;
    }
    identity = pickOne(identityPool.length ? identityPool : OPENING_IDENTITIES, rng) ?? identity;
    if (identity) next.identityId = identity.id;
  }

  if (!locks.path) {
    const baseAllowed: OpeningPathCategory[] = identity?.allowedPaths.length
      ? [...identity.allowedPaths]
      : ['immortal'];
    const allowedPaths: OpeningPathCategory[] =
      mode === 'sandbox'
        ? ['immortal', 'mortal_martial', 'pure_mortal']
        : baseAllowed.filter(path => path === 'immortal' || (birthplace?.supportsMortal ?? true));
    const chosenPath =
      pickOne(allowedPaths.length ? allowedPaths : (['immortal'] as OpeningPathCategory[]), rng) ?? 'immortal';
    next.pathCategory = chosenPath;

    const realmTier =
      mode === 'sandbox'
        ? pickOne(OPENING_REALM_TIERS, rng)
        : pickRealmTierForPath(chosenPath, rng);
    if (realmTier) {
      next.realmTierId = realmTier.id;
      next.age = Math.max(14, realmTier.age + Math.floor(rng() * 5) - 2);
    }

    const immortalRoot = pickOne(OPENING_IMMORTAL_ROOTS, rng);
    if (immortalRoot) next.immortalRootId = immortalRoot.id;

    const martialPool =
      mode === 'balanced' && realmTier?.martialTier
        ? OPENING_MARTIAL_PATHS.filter(item => item.tier === realmTier.martialTier)
        : OPENING_MARTIAL_PATHS;
    const martialPath = pickOne(martialPool.length ? martialPool : OPENING_MARTIAL_PATHS, rng);
    if (martialPath) next.martialPathId = martialPath.id;

    delete next.customSpiritRoot;
    delete next.customPhysique;
    delete next.customTechnique;
    delete next.customWeapon;
  }

  if (!locks.traits) {
    const seedPool =
      mode === 'sandbox'
        ? OPENING_DAO_SEEDS
        : OPENING_DAO_SEEDS.filter(item => item.suitablePaths.includes(next.pathCategory));
    const scarPool =
      mode === 'sandbox'
        ? OPENING_DAO_SCARS
        : OPENING_DAO_SCARS.filter(item => item.suitablePaths.includes(next.pathCategory));

    const chosenSeeds = pickUnique(seedPool.length ? seedPool : OPENING_DAO_SEEDS, rng() > 0.55 ? 2 : 1, rng);
    next.daoSeedIds = chosenSeeds.map(item => item.id);

    const tierWeight = findRealmTierById(next.realmTierId)?.fateWeight ?? 0;
    const rootWeight =
      next.pathCategory === 'immortal'
        ? (OPENING_IMMORTAL_ROOTS.find(item => item.id === next.immortalRootId)?.fateWeight ?? 0)
        : (OPENING_MARTIAL_PATHS.find(item => item.id === next.martialPathId)?.fateWeight ?? 0);
    const seedWeight = chosenSeeds.reduce((sum, item) => sum + normalizeTraitWeight(item), 0);
    const scarCount =
      mode === 'balanced' && tierWeight + rootWeight + seedWeight >= 7
        ? 2
        : rng() > 0.2
          ? 1
          : 0;
    const chosenScars = pickUnique(scarPool.length ? scarPool : OPENING_DAO_SCARS, scarCount, rng);
    next.daoScarIds = chosenScars.map(item => item.id);
  }

  if (!locks.relic) {
    const relicPool =
      mode === 'sandbox'
        ? OPENING_KARMIC_RELICS
        : OPENING_KARMIC_RELICS.filter(item => item.suitablePaths.includes(next.pathCategory));
    const relic = pickOne(relicPool.length ? relicPool : OPENING_KARMIC_RELICS, rng);
    next.relicId = relic?.id ?? null;
  }

  if (!locks.stormEye) {
    const stormPool =
      mode === 'sandbox' || !birthplace
        ? OPENING_STORM_EYES
        : OPENING_STORM_EYES.filter(item => item.plane === birthplace.plane || item.domain === birthplace.domain);
    const storm = pickOne(stormPool.length ? stormPool : OPENING_STORM_EYES, rng);
    next.stormEyeId = storm?.id ?? null;
  }

  if (!locks.heroine) {
    let heroinePool = OPENING_HEROINE_LINKS;
    if (mode === 'balanced' && birthplace) {
      const recommended = OPENING_HEROINE_LINKS.filter(item => birthplace.recommendedHeroines.includes(item.name));
      const samePlane = OPENING_HEROINE_LINKS.filter(item => item.homePlane === birthplace.plane);
      if (recommended.length) heroinePool = recommended;
      else if (samePlane.length) heroinePool = samePlane;
    }
    const chosenHeroine = pickOne(heroinePool, rng);
    next.heroineName = chosenHeroine?.name ?? null;

    const cutPool =
      mode === 'balanced' && next.pathCategory !== 'immortal'
        ? OPENING_HEROINE_CUTS.filter(item => item.mortalFriendly)
        : OPENING_HEROINE_CUTS;
    const chosenCut = pickOne(cutPool.length ? cutPool : OPENING_HEROINE_CUTS, rng);
    if (chosenCut) next.heroineCutId = chosenCut.id;
  }

  return next;
}

export function assessFateBalance(draft: OpeningDraft): FateBalanceAssessment {
  const warnings: string[] = [];
  const birthplace = findBirthplaceById(draft.birthplaceId);
  const identity = findIdentityById(draft.identityId);
  const realmTier = findRealmTierById(draft.realmTierId);
  const immortalRoot = OPENING_IMMORTAL_ROOTS.find(item => item.id === draft.immortalRootId);
  const martialPath = OPENING_MARTIAL_PATHS.find(item => item.id === draft.martialPathId);
  const relic = OPENING_KARMIC_RELICS.find(item => item.id === draft.relicId);
  const heroine = OPENING_HEROINE_LINKS.find(item => item.name === draft.heroineName);
  const seeds = OPENING_DAO_SEEDS.filter(item => draft.daoSeedIds.includes(item.id));
  const scars = OPENING_DAO_SCARS.filter(item => draft.daoScarIds.includes(item.id));

  let score = 0;
  score += realmTier?.fateWeight ?? 0;
  score += draft.pathCategory === 'immortal' ? (immortalRoot?.fateWeight ?? 0) : (martialPath?.fateWeight ?? 0);
  score += seeds.reduce((sum, item) => sum + normalizeTraitWeight(item), 0);
  score += scars.reduce((sum, item) => sum + normalizeTraitWeight(item), 0);
  score += relic?.fateWeight ?? 0;

  if (draft.pathCategory !== 'immortal' && realmTier && realmTier.level > 0) {
    warnings.push('当前所选为凡尘脉络，但境界档位带有修仙灵阶，建议在均衡模式下改择零阶凡档。');
  }
  if (draft.pathCategory === 'immortal' && realmTier && realmTier.level === 0) {
    warnings.push('当前所选为仙道修途，但境界档位尚在凡胎零阶，开局需先引气入体。');
  }
  if (birthplace && draft.pathCategory !== 'immortal' && !birthplace.supportsMortal) {
    warnings.push(`${birthplace.shortName}灵煞或界压极重，凡躯立足险峻，须借机缘或沙盒奇局托底。`);
  }
  if (identity && !identity.allowedPaths.includes(draft.pathCategory)) {
    warnings.push(`${identity.name}旧例多走其余道途，此番跨脉出身容易引人侧目。`);
  }
  if (birthplace && identity && identity.plane !== birthplace.plane) {
    warnings.push(`落脚界域与${identity.name}本属界域相隔一重天渊，开局自带跨界流落因果。`);
  }
  if (birthplace && heroine && heroine.homePlane !== birthplace.plane) {
    warnings.push(`${heroine.name}常居异界，与此地相逢必有一段越界奔赴的隐因。`);
  }
  if (score >= 8 && scars.length === 0) {
    warnings.push('命格福泽极厚却无道伤掣肘，天道容易在后续局势里补下更重的暗劫。');
  }
  if (score <= -5) {
    warnings.push('所负劫数与道伤偏重，初入江湖步步皆险，宜先谋立身之计。');
  }

  let label = '天衡澄明';
  if (draft.mode === 'sandbox' && warnings.length >= 2) label = '鸿蒙异数';
  else if (score >= 9) label = '紫微临命';
  else if (score >= 5) label = '福缘鼎盛';
  else if (score <= -4) label = '逆命险途';
  else if (draft.pathCategory !== 'immortal') label = '红尘潜鳞';

  return { score, label, warnings };
}
