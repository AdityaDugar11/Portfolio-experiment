export type JunagarhVariantMode = 'blockout' | 'realism';
export type JunagarhMaterialTier = 'blockout' | '05-2b-1' | '05-2b-2' | '05-2b-3' | '05-2b-4' | '05-2b-5';
export type JunagarhQualityMode = 'standard' | 'balanced' | 'high';

export interface JunagarhResolvedVariant {
  readonly variant: JunagarhVariantMode;
  readonly isRealism: boolean;
  readonly materialTier: JunagarhMaterialTier;
  readonly isRich: boolean;
  readonly isV3: boolean;
  readonly isV4: boolean;
  readonly isV5: boolean;
  readonly quality: JunagarhQualityMode;
}

/**
 * Centralized URL query resolution for standalone Junagarh Fort verification:
 * - Default root URL `/` -> latest Phase 05.2B.5 (`realism` + `05-2b-5` + balanced bounded DPR)
 * - `?variant=blockout` -> Phase 05.2B rejected blockout (`blockout`)
 * - `?variant=realism` -> Phase 05.2B.1 realism baseline (`05-2b-1`)
 * - `?variant=realism&materials=05-2b-2` -> Phase 05.2B.2 material checkpoint (`05-2b-2`)
 * - `?variant=realism&materials=05-2b-3` -> Phase 05.2B.3 checkpoint (`05-2b-3`)
 * - `?variant=realism&materials=05-2b-4` or `?materials=05-2b-4` -> Phase 05.2B.4 checkpoint (`05-2b-4`)
 * - `?variant=realism&materials=rich` or `?materials=05-2b-5` -> latest (`05-2b-5`)
 * - `?quality=high|balanced|standard` -> bounded rendering resolution tier on latest `05-2b-5`
 */
export function resolveJunagarhVariant(search: string = location.search): JunagarhResolvedVariant {
  const params = new URLSearchParams(search);
  const rawVariant = params.get('variant');
  const rawMaterials = params.get('materials');
  const rawQuality = params.get('quality');
  const quality: JunagarhQualityMode =
    rawQuality === 'high' || rawQuality === 'hq' || params.get('hq') === '1'
      ? 'high'
      : rawQuality === 'standard' || rawQuality === 'native'
        ? 'standard'
        : 'balanced';

  if (rawVariant === 'blockout') {
    return {
      variant: 'blockout',
      isRealism: false,
      materialTier: 'blockout',
      isRich: false,
      isV3: false,
      isV4: false,
      isV5: false,
      quality: 'standard',
    };
  }

  if (rawMaterials === '05-2b-2') {
    return {
      variant: 'realism',
      isRealism: true,
      materialTier: '05-2b-2',
      isRich: true,
      isV3: false,
      isV4: false,
      isV5: false,
      quality: 'standard',
    };
  }

  if (rawMaterials === '05-2b-3') {
    return {
      variant: 'realism',
      isRealism: true,
      materialTier: '05-2b-3',
      isRich: true,
      isV3: true,
      isV4: false,
      isV5: false,
      quality: 'standard',
    };
  }

  if (rawMaterials === '05-2b-4') {
    return {
      variant: 'realism',
      isRealism: true,
      materialTier: '05-2b-4',
      isRich: true,
      isV3: true,
      isV4: true,
      isV5: false,
      quality: 'standard',
    };
  }

  if (rawVariant === 'realism' && (rawMaterials === null || rawMaterials === '05-2b-1' || rawMaterials === 'base')) {
    return {
      variant: 'realism',
      isRealism: true,
      materialTier: '05-2b-1',
      isRich: false,
      isV3: false,
      isV4: false,
      isV5: false,
      quality: 'standard',
    };
  }

  return {
    variant: 'realism',
    isRealism: true,
    materialTier: '05-2b-5',
    isRich: true,
    isV3: true,
    isV4: true,
    isV5: true,
    quality,
  };
}
