export interface TablePoint {
  x: number;
  y: number;
}

/**
 * Interpolasi linier terhadap daftar titik yang terurut naik berdasarkan x.
 * Nilai di luar rentang akan di-clamp ke titik ujung (dengan flag clamped=true)
 * agar hasil tidak keluar batas tabel secara liar.
 */
export function interpolateLinear(
  x: number,
  points: readonly TablePoint[]
): { value: number; clamped: boolean } {
  if (points.length === 0) {
    throw new Error("Tabel interpolasi tidak boleh kosong.");
  }

  const first = points[0];
  const last = points[points.length - 1];

  if (x <= first.x) {
    return { value: first.y, clamped: x < first.x };
  }
  if (x >= last.x) {
    return { value: last.y, clamped: x > last.x };
  }

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (x >= p1.x && x <= p2.x) {
      if (p2.x === p1.x) {
        return { value: p1.y, clamped: false };
      }
      const ratio = (x - p1.x) / (p2.x - p1.x);
      return {
        value: p1.y + ratio * (p2.y - p1.y),
        clamped: false,
      };
    }
  }

  return { value: last.y, clamped: true };
}

export function roundTo(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatIdNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "-";
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatIdInteger(value: number): string {
  if (!Number.isFinite(value)) return "-";
  return Math.round(value).toLocaleString("id-ID");
}
