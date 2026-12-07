"use client";

import {
  formatIdInteger,
  formatIdNumber,
  type MajorMedianType,
  type UnsignalizedGeometryMeta,
} from "@/lib/pkji2023";

interface IntersectionSvgProps {
  geometry: UnsignalizedGeometryMeta;
  majorApproachWidthM: number;
  minorApproachWidthM: number;
  majorMedian: MajorMedianType;
  majorFlowSmp: number;
  minorFlowSmp: number;
}

export function IntersectionSvg({
  geometry,
  majorApproachWidthM,
  minorApproachWidthM,
  majorMedian,
  majorFlowSmp,
  minorFlowSmp,
}: IntersectionSvgProps) {
  const { code, arms, majorLanes, minorLanes, averageApproachWidthM } = geometry;

  const svgW = 640;
  const svgH = 290;
  const cx = svgW / 2;
  const cy = arms === 3 ? 112 : svgH / 2;

  const hasMedian = majorMedian !== "tanpa_median";
  const medianH = majorMedian === "median_lebar" ? 16 : hasMedian ? 9 : 0;

  // Lebar visual lengan mayor (horizontal) & minor (vertikal)
  const majorHalfH = majorLanes === 4 ? 38 : 26;
  const majorTotalH = majorHalfH * 2 + medianH;
  const minorTotalW = minorLanes === 4 ? 82 : 54;

  const majorTop = cy - majorTotalH / 2;
  const majorBottom = cy + majorTotalH / 2;
  const minorLeft = cx - minorTotalW / 2;
  const minorRight = cx + minorTotalW / 2;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Sketsa Denah Simpang Otomatis
          </h3>
          <p className="text-xs text-slate-500">
            Tipe Simpang <span className="font-mono font-bold text-slate-800">{code}</span>{" "}
            • {arms === 3 ? "Simpang-3 (T)" : "Simpang-4 (+)"} • Mayor {majorLanes}{" "}
            lajur, Minor {minorLanes} lajur
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
          <span className="rounded-md bg-blue-50 px-2 py-1 text-blue-700">
            L_R = {formatIdNumber(averageApproachWidthM, 2)} m
          </span>
          {hasMedian && (
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-emerald-800">
              {majorMedian === "median_lebar" ? "Median Lebar" : "Median Sempit"}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        role="img"
        aria-label={`Sketsa denah simpang tak bersinyal tipe ${code}`}
        className="h-auto w-full rounded-lg border border-slate-100 bg-slate-50"
      >
        {/* Area Jalan Mayor (Horizontal penuh) */}
        <rect
          x={28}
          y={majorTop}
          width={svgW - 56}
          height={majorTotalH}
          fill="#334155"
        />

        {/* Area Jalan Minor (Vertikal: bawah saja untuk simpang-3, atas+bawah untuk simpang-4) */}
        {arms === 4 ? (
          <rect
            x={minorLeft}
            y={18}
            width={minorTotalW}
            height={svgH - 36}
            fill="#334155"
          />
        ) : (
          <rect
            x={minorLeft}
            y={cy}
            width={minorTotalW}
            height={svgH - cy - 18}
            fill="#334155"
          />
        )}

        {/* Garis tepi putih */}
        <line
          x1={28}
          y1={majorTop + 1.5}
          x2={arms === 4 ? minorLeft : svgW - 28}
          y2={majorTop + 1.5}
          stroke="#ffffff"
          strokeWidth="2"
        />
        {arms === 4 && (
          <line
            x1={minorRight}
            y1={majorTop + 1.5}
            x2={svgW - 28}
            y2={majorTop + 1.5}
            stroke="#ffffff"
            strokeWidth="2"
          />
        )}
        <line
          x1={28}
          y1={majorBottom - 1.5}
          x2={minorLeft}
          y2={majorBottom - 1.5}
          stroke="#ffffff"
          strokeWidth="2"
        />
        <line
          x1={minorRight}
          y1={majorBottom - 1.5}
          x2={svgW - 28}
          y2={majorBottom - 1.5}
          stroke="#ffffff"
          strokeWidth="2"
        />

        {/* Marka tengah Jalan Mayor (atau Median) */}
        {hasMedian ? (
          <>
            <rect
              x={28}
              y={cy - medianH / 2}
              width={minorLeft - 28 - 10}
              height={medianH}
              rx={3}
              fill="#dcfce7"
              stroke="#16a34a"
              strokeWidth="1.5"
            />
            <rect
              x={minorRight + 10}
              y={cy - medianH / 2}
              width={svgW - 28 - (minorRight + 10)}
              height={medianH}
              rx={3}
              fill="#dcfce7"
              stroke="#16a34a"
              strokeWidth="1.5"
            />
          </>
        ) : (
          <>
            <line
              x1={34}
              y1={cy}
              x2={minorLeft - 8}
              y2={cy}
              stroke="#facc15"
              strokeWidth="2"
              strokeDasharray="8 6"
            />
            <line
              x1={minorRight + 8}
              y1={cy}
              x2={svgW - 34}
              y2={cy}
              stroke="#facc15"
              strokeWidth="2"
              strokeDasharray="8 6"
            />
          </>
        )}

        {/* Marka pemisah lajur tambahan pada Mayor 4 lajur */}
        {majorLanes === 4 && (
          <>
            <line
              x1={34}
              y1={majorTop + majorHalfH / 2}
              x2={minorLeft - 8}
              y2={majorTop + majorHalfH / 2}
              stroke="#e2e8f0"
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />
            <line
              x1={minorRight + 8}
              y1={majorTop + majorHalfH / 2}
              x2={svgW - 34}
              y2={majorTop + majorHalfH / 2}
              stroke="#e2e8f0"
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />
            <line
              x1={34}
              y1={majorBottom - majorHalfH / 2}
              x2={minorLeft - 8}
              y2={majorBottom - majorHalfH / 2}
              stroke="#e2e8f0"
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />
            <line
              x1={minorRight + 8}
              y1={majorBottom - majorHalfH / 2}
              x2={svgW - 34}
              y2={majorBottom - majorHalfH / 2}
              stroke="#e2e8f0"
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />
          </>
        )}

        {/* Marka tengah Jalan Minor */}
        <line
          x1={cx}
          y1={majorBottom + 8}
          x2={cx}
          y2={svgH - 22}
          stroke="#facc15"
          strokeWidth="2"
          strokeDasharray="7 5"
        />
        {arms === 4 && (
          <line
            x1={cx}
            y1={22}
            x2={cx}
            y2={majorTop - 8}
            stroke="#facc15"
            strokeWidth="2"
            strokeDasharray="7 5"
          />
        )}

        {/* Garis Give-Way (prioritas minor) */}
        <line
          x1={minorLeft + 4}
          y1={majorBottom + 3}
          x2={cx - 2}
          y2={majorBottom + 3}
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeDasharray="5 3"
        />
        {arms === 4 && (
          <line
            x1={cx + 2}
            y1={majorTop - 3}
            x2={minorRight - 4}
            y2={majorTop - 3}
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeDasharray="5 3"
          />
        )}

        {/* Panah arus Mayor (Kiri -> Kanan & Kanan -> Kiri) */}
        <g transform={`translate(115, ${majorBottom - majorHalfH / 2})`}>
          <line
            x1="-22"
            y1="0"
            x2="18"
            y2="0"
            stroke="#93c5fd"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <polygon points="24,0 13,-5.5 13,5.5" fill="#93c5fd" />
        </g>
        <g transform={`translate(${svgW - 115}, ${majorTop + majorHalfH / 2})`}>
          <line
            x1="22"
            y1="0"
            x2="-18"
            y2="0"
            stroke="#93c5fd"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <polygon points="-24,0 -13,-5.5 -13,5.5" fill="#93c5fd" />
        </g>

        {/* Panah arus Minor (masuk ke simpang) */}
        <g transform={`translate(${minorLeft + minorTotalW * 0.27}, ${svgH - 52})`}>
          <line
            x1="0"
            y1="16"
            x2="0"
            y2="-12"
            stroke="#fde047"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <polygon points="0,-18 -5.5,-7 5.5,-7" fill="#fde047" />
        </g>
        {arms === 4 && (
          <g transform={`translate(${minorRight - minorTotalW * 0.27}, 48)`}>
            <line
              x1="0"
              y1="-16"
              x2="0"
              y2="12"
              stroke="#fde047"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <polygon points="0,18 -5.5,7 5.5,7" fill="#fde047" />
          </g>
        )}

        {/* Label Jalan Mayor & Minor */}
        <rect
          x={36}
          y={majorTop - 30}
          width={215}
          height={22}
          rx={5}
          fill="#eff6ff"
          stroke="#bfdbfe"
        />
        <text
          x={44}
          y={majorTop - 15}
          fontSize="10.5"
          fontWeight="600"
          fill="#1e40af"
        >
          Jalan Mayor • L={formatIdNumber(majorApproachWidthM, 2)} m •{" "}
          {formatIdInteger(majorFlowSmp)} SMP/j
        </text>

        <rect
          x={minorRight + 14}
          y={svgH - 56}
          width={205}
          height={36}
          rx={5}
          fill="#fefce8"
          stroke="#fde047"
        />
        <text
          x={minorRight + 22}
          y={svgH - 40}
          fontSize="10.5"
          fontWeight="600"
          fill="#854d0e"
        >
          Jalan Minor ({minorLanes} lajur)
        </text>
        <text
          x={minorRight + 22}
          y={svgH - 26}
          fontSize="10"
          fill="#a16207"
        >
          L={formatIdNumber(minorApproachWidthM, 2)} m •{" "}
          {formatIdInteger(minorFlowSmp)} SMP/jam
        </text>

        {/* Kode simpang di pusat */}
        <rect
          x={cx - 22}
          y={cy - 11}
          width={44}
          height={22}
          rx={6}
          fill="#0f172a"
          opacity="0.88"
        />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#ffffff"
        >
          {code}
        </text>
      </svg>
    </div>
  );
}
