export interface EmissionFactorSnapshot {
  readonly snapshotId: string;
  readonly effectiveFrom: string;
  readonly effectiveTo: string;
  readonly gwpStandard: 'AR5' | 'AR6';
  readonly factorsMicroTco2ePerUnit: Readonly<Record<string, bigint>>;
}

export interface ActivityRecord {
  readonly recordId: string;
  readonly scope: 1 | 2 | 3;
  readonly factorKey: string;
  readonly quantityText: string;
}

export interface GhgSummary {
  readonly scope1Tco2e: string;
  readonly scope2Tco2e: string;
  readonly scope3Tco2e: string;
  readonly totalTco2e: string;
  readonly gwpStandard: 'AR5' | 'AR6';
}

export interface DomainResultV1<T> {
  readonly schemaVersion: 'DomainResult/v1';
  readonly domain: 'ghg';
  readonly pinnedSnapshotId: string;
  readonly data: T;
  readonly warnings: readonly string[];
}

function parseMilliQuantity(raw: string): bigint {
  const clean = raw.trim().replace(/[,_\s]/g, '');
  if (!/^\d+(\.\d+)?$/.test(clean)) throw new Error(`Invalid quantity: ${raw}`);
  const [w, f = ''] = clean.split('.');
  return BigInt(w ?? '0') * 1000n + BigInt(f.padEnd(3, '0').slice(0, 3));
}

function formatMicroTco2e(micro: bigint): string {
  const whole = micro / 1_000_000n;
  const frac = (micro % 1_000_000n).toString().padStart(6, '0');
  return `${whole.toString()}.${frac}`;
}

export function calculateGhgInventoryV2(
  records: readonly ActivityRecord[],
  snapshot: EmissionFactorSnapshot,
  asOfDate: string,
): DomainResultV1<GhgSummary> {
  const warnings: string[] = [];
  if (asOfDate < snapshot.effectiveFrom || asOfDate > snapshot.effectiveTo) {
    warnings.push(`Emission factor snapshot ${snapshot.snapshotId} is outside effective period.`);
  }
  let s1 = 0n;
  let s2 = 0n;
  let s3 = 0n;
  for (const r of records) {
    const factor = snapshot.factorsMicroTco2ePerUnit[r.factorKey];
    if (factor === undefined) {
      warnings.push(`Missing emission factor for ${r.factorKey} in ${snapshot.snapshotId}.`);
      continue;
    }
    const qtyMilli = parseMilliQuantity(r.quantityText);
    const microT = (qtyMilli * factor + 500n) / 1000n;
    if (r.scope === 1) s1 += microT;
    else if (r.scope === 2) s2 += microT;
    else s3 += microT;
  }
  return {
    schemaVersion: 'DomainResult/v1',
    domain: 'ghg',
    pinnedSnapshotId: snapshot.snapshotId,
    data: {
      scope1Tco2e: formatMicroTco2e(s1),
      scope2Tco2e: formatMicroTco2e(s2),
      scope3Tco2e: formatMicroTco2e(s3),
      totalTco2e: formatMicroTco2e(s1 + s2 + s3),
      gwpStandard: snapshot.gwpStandard,
    },
    warnings,
  };
}
