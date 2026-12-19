import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateGhgInventoryV2 } from '../lib/v2-domain-ops.js';

test('calculateGhgInventoryV2 aggregates Scope 1/2/3 with BigInt micro-tCO2e precision', () => {
  const res = calculateGhgInventoryV2(
    [
      { recordId: 'R1', scope: 2, factorKey: 'grid-cn-kwh', quantityText: '1,000.000' },
      { recordId: 'R2', scope: 1, factorKey: 'diesel-liter', quantityText: '100' },
    ],
    {
      snapshotId: 'ghg-2026-ar6',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
      gwpStandard: 'AR6',
      factorsMicroTco2ePerUnit: {
        'grid-cn-kwh': 570n,
        'diesel-liter': 2680n,
      },
    },
    '2026-06-01',
  );
  assert.equal(res.schemaVersion, 'DomainResult/v1');
  assert.equal(res.data.scope1Tco2e, '0.268000');
  assert.equal(res.data.scope2Tco2e, '0.570000');
  assert.equal(res.data.totalTco2e, '0.838000');
});
