import { OPENING_BIRTHPLACES } from './catalog-birthplaces';
import {
  OPENING_HEROINE_CUTS,
  OPENING_HEROINE_LINKS,
  OPENING_KARMIC_RELICS,
  OPENING_SCENARIO_PRESETS,
  OPENING_STORM_EYES,
} from './catalog-fates-heroines';
import { OPENING_IDENTITIES } from './catalog-identities';
import {
  OPENING_DAO_SCARS,
  OPENING_DAO_SEEDS,
  OPENING_IMMORTAL_ROOTS,
  OPENING_MARTIAL_PATHS,
  OPENING_REALM_TIERS,
  OPENING_TRAITS,
} from './catalog-paths-traits';
import type { CosmosPlane, OpeningBirthplaceSpec, OpeningIdentitySpec } from './types';

export {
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
  OPENING_TRAITS,
};

const BIRTHPLACE_BY_ID = new Map<string, OpeningBirthplaceSpec>(OPENING_BIRTHPLACES.map(item => [item.id, item]));
const IDENTITY_BY_ID = new Map<string, OpeningIdentitySpec>(OPENING_IDENTITIES.map(item => [item.id, item]));

export function findBirthplaceById(id: string): OpeningBirthplaceSpec | undefined {
  return BIRTHPLACE_BY_ID.get(id);
}

export function findBirthplaceByPoiId(poiId: string, plane?: CosmosPlane): OpeningBirthplaceSpec | undefined {
  if (!poiId) return undefined;
  return OPENING_BIRTHPLACES.find(item => item.poiId === poiId && (!plane || item.plane === plane));
}

export function findIdentityById(id: string): OpeningIdentitySpec | undefined {
  return IDENTITY_BY_ID.get(id);
}

export function getIdentitiesForBirthplace(birthplaceId: string, poiId?: string): OpeningIdentitySpec[] {
  const bp = findBirthplaceById(birthplaceId) ?? (poiId ? findBirthplaceByPoiId(poiId) : undefined);
  const targetPoiId = poiId || bp?.poiId;
  const exact: OpeningIdentitySpec[] = [];
  const sameDomain: OpeningIdentitySpec[] = [];
  const crossPlane: OpeningIdentitySpec[] = [];
  const seen = new Set<string>();

  const pushUnique = (bucket: OpeningIdentitySpec[], item: OpeningIdentitySpec) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    bucket.push(item);
  };

  for (const identity of OPENING_IDENTITIES) {
    if (identity.defaultBirthplaceId === birthplaceId || (targetPoiId && identity.poiId === targetPoiId)) {
      pushUnique(exact, identity);
    }
  }

  if (bp) {
    for (const identity of OPENING_IDENTITIES) {
      if (identity.plane === bp.plane && identity.domain === bp.domain) {
        pushUnique(sameDomain, identity);
      }
    }
  }

  for (const identity of OPENING_IDENTITIES) {
    if (identity.group === 'cross_plane_native') {
      pushUnique(crossPlane, identity);
    }
  }

  return [...exact, ...sameDomain, ...crossPlane];
}
