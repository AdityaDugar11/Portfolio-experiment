export type JunagarhVariantMode = 'blockout' | 'realism';
export type JunagarhMaterialTier = 'blockout' | '05-2b-1' | '05-2b-2' | '05-2b-3';

export interface JunagarhResolvedVariant {
  readonly variant: JunagarhVariantMode;
  readonly isRealism: boolean;
  readonly materialTier: JunagarhMaterialTier;
  readonly isRich: boolean;
  readonly isV3: boolean;
}

/**
 * Centralized URL query resolution for standalone Junagarh Fort verification:
 * - Default root URL `/` -> latest Phase 05.2B.3 (`realism` + `05-2b-3`)
 * - `?variant=blockout` -> Phase 05.2B rejected blockout (`blockout`)
 * - `?variant=realism` -> Phase 05.2B.1 realism baseline (`05-2b-1`)
 * - `?variant=realism&materials=05-2b-2` -> Phase 05.2B.2 material checkpoint (`05-2b-2`)
 * - `?variant=realism&materials=rich` or `?materials=05-2b-3` -> latest (`05-2b-3`)
 */
export function resolveJunagarhVariant(search: string = location.search): JunagarhResolvedVariant {
  const params = new URLSearchParams(search);
  const rawVariant = params.get('variant');
  const rawMaterials = params.get('materials');

  if (rawVariant === 'blockout') {
    return {
      variant: 'blockout',
      isRealism: false,
      materialTier: 'blockout',
      isRich: false,
      isV3: false,
    };
  }

  if (rawMaterials === '05-2b-2') {
    return {
      variant: 'realism',
      isRealism: true,
      materialTier: '05-2b-2',
      isRich: true,
      isV3: false,
    };
  }

  if (rawVariant === 'realism' && (rawMaterials === null || rawMaterials === '05-2b-1' || rawMaterials === 'base')) {
    return {
      variant: 'realism',
      isRealism: true,
      materialTier: '05-2b-1',
      isRich: false,
      isV3: false,
    };
  }

  return {
    variant: 'realism',
    isRealism: true,
    materialTier: '05-2b-3',
    isRich: true,
    isV3: true,
  };
}
