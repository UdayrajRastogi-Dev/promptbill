import { describe, it, expect } from 'vitest';
import { MODELS } from '@/lib/pricing';

describe('Pricing Catalog Integrity', () => {
  it('supports at least 6 providers with flagship, mid-tier, and smallest models', () => {
    const providers = new Set(MODELS.map((m) => m.provider));
    expect(providers.size).toBeGreaterThanOrEqual(6);

    for (const provider of providers) {
      const tiers = new Set(
        MODELS.filter((m) => m.provider === provider).map((m) => m.tierSize)
      );
      expect(tiers.has('flagship')).toBe(true);
      expect(tiers.has('mid-tier')).toBe(true);
      expect(tiers.has('smallest')).toBe(true);
    }
  });
});