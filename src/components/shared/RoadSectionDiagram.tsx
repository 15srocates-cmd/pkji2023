"use client";

import { useState } from "react";
import { formatIdNumber, type AlignmentTerrain, type RoadSideType } from "@/lib/pkji2023";

type DiagramViewMode = "cross_section" | "plan_view";

export interface RoadSectionDiagramProps {
  title: string;
  roadType: string;
  analysisScopeLabel: string;
  isDivided: boolean;
  isOneWay?: boolean;
  totalPhysicalLanes: number;
  laneWidthM: number;
  sideType: RoadSideType;
  sideWidthM: number;
  terrain?: AlignmentTerrain;
  doubleCenterLine?: boolean;
}

const TERRAIN_LABEL: Record<AlignmentTerrain, string> = {
  datar: "Alinyemen Datar",
  bukit: "Alinyemen Perbukitan",
  gunung: "Alinyemen Pegunungan",
};

/**
 * Siluet kendaraan tampak depan (menuju pembaca / keluar bidang)
 */
function CarFrontSilhouette({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Ban kiri & kanan */}
      <rect x="-15" y="-6" width="5.5" height="6" rx="1.5" fill="#0f172a" />
      <rect x="9.5" y="-6" width="5.5" height="6" rx="1.5" fill="#0f172a" />
      {/* Bodi bawah */}
      <rect x="-16" y="-17" width="32" height="12" rx="3" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1" />
      {/* Kabin & kaca depan */}
      <path
        d="M -11 -17 L -8 -26 L 8 -26 L 11 -17 Z"
        fill="#2563eb"
        stroke="#1e3a8a"
        strokeWidth="1"
      />
      <path d="M -8.5 -18 L -6.5 -24 L 6.5 -24 L 8.5 -18 Z" fill="#bfdbfe" />
      {/* Spion */}
      <rect x="-14" y="-19" width="3" height="2" rx="0.5" fill="#1e3a8a" />
      <rect x="11" y="-19" width="3" height="2" rx="0.5" fill="#1e3a8a" />
      {/* Lampu depan kuning terang */}
      <rect x="-13.5" y="-14" width="5" height="3.2" rx="1" fill="#fef08a" />
      <rect x="8.5" y="-14" width="5" height="3.2" rx="1" fill="#fef08a" />
      {/* Grille */}
      <rect x="-5" y="-13.5" width="10" height="3.5" rx="1" fill="#0f172a" opacity="0.65" />
    </g>
  );
}

/**
 * Siluet kendaraan tampak belakang (menjauhi pembaca / masuk bidang)
 */
function CarRearSilhouette({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Ban kiri & kanan */}
      <rect x="-15" y="-6" width="5.5" height="6" rx="1.5" fill="#0f172a" />
      <rect x="9.5" y="-6" width="5.5" height="6" rx="1.5" fill="#0f172a" />
      {/* Bodi bawah */}
      <rect x="-16" y="-17" width="32" height="12" rx="3" fill="#475569" stroke="#1e293b" strokeWidth="1" />
      {/* Kabin & kaca belakang */}
      <path
        d="M -11 -17 L -8.5 -25.5 L 8.5 -25.5 L 11 -17 Z"
        fill="#64748b"
        stroke="#1e293b"
        strokeWidth="1"
      />
      <path d="M -8 -18 L -6.5 -23.5 L 6.5 -23.5 L 8 -18 Z" fill="#cbd5e1" />
      {/* Lampu belakang merah */}
      <rect x="-14" y="-14.5" width="6" height="3.2" rx="1" fill="#ef4444" />
      <rect x="8" y="-14.5" width="6" height="3.2" rx="1" fill="#ef4444" />
      {/* Plat nomor */}
      <rect x="-4" y="-11.5" width="8" height="3" rx="0.5" fill="#f8fafc" />
    </g>
  );
}

export function RoadSectionDiagram({
  title,
  roadType,
  analysisScopeLabel,
  isDivided,
  isOneWay = false,
  totalPhysicalLanes,
  laneWidthM,
  sideType,
  sideWidthM,
  terrain,
  doubleCenterLine = false,
}: RoadSectionDiagramProps) {
  const [viewMode, setViewMode] = useState<DiagramViewMode>("cross_section");

  const safeSideWidthM = Math.max(0, sideWidthM);
  const medianWidthM = isDivided ? 1.6 : 0;

  const svgWidth = 660;
  const svgHeight = 250;
  const paddingX = 44;
  const usableWidth = svgWidth - paddingX * 2;

  const visualSideM = Math.max(0.85, Math.min(2.4, safeSideWidthM || 0.85));
  const visualLaneM = Math.max(2.6, Math.min(4.2, laneWidthM));
  const totalVisualM =
    visualSideM * 2 + totalPhysicalLanes * visualLaneM + medianWidthM;

  const pxPerM = usableWidth / totalVisualM;
  const sidePx = visualSideM * pxPerM;
  const lanePx = visualLaneM * pxPerM;
  const medianPx = medianWidthM * pxPerM;

  const leftSideX = paddingX;
  const leftLanesCount = isDivided ? totalPhysicalLanes / 2 : totalPhysicalLanes;
  const rightLanesCount = isDivided ? totalPhysicalLanes / 2 : 0;

  const leftCarriagewayX = leftSideX + sidePx;
  const leftCarriagewayW = leftLanesCount * lanePx;
  const medianX = leftCarriagewayX + leftCarriagewayW;
  const rightCarriagewayX = medianX + medianPx;
  const rightCarriagewayW = rightLanesCount * lanePx;
  const rightSideX = rightCarriagewayX + rightCarriagewayW;
  const outerRightX = rightSideX + sidePx;

  const totalCarriagewayM = totalPhysicalLanes * laneWidthM;
  const halfUndivided = totalPhysicalLanes / 2;
  const sideShortLabel = sideType === "bahu" ? "Bahu (Lbe)" : "Kereb (Lkp)";
  const carScale = Math.min(1, Math.max(0.68, (lanePx * 0.62) / 36));

  // Koordinat Potongan Melintang (Cross-Section)
  const surfaceY = 148;
  const asphaltThickness = 10;
  const baseThickness = 14;
  const curbRise = 12;
  const groundY = surfaceY + asphaltThickness + baseThickness;

  // Koordinat Tampak Atas (Plan View)
  const planTopY = 58;
  const planRoadH = 92;
  const planBottomY = planTopY + planRoadH;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {viewMode === "cross_section"
              ? `${title} — Potongan Melintang`
              : `${title} — Tampak Atas (Denah Lajur)`}
          </h3>
          <p className="text-xs text-slate-500">
            Tipe <span className="font-semibold text-slate-700">{roadType}</span>{" "}
            • {analysisScopeLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {terrain && (
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800">
              {TERRAIN_LABEL[terrain]}
            </span>
          )}

          {/* Toggle sudut pandang (disembunyikan saat cetak) */}
          <div className="no-print inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setViewMode("cross_section")}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                viewMode === "cross_section"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Potongan Melintang
            </button>
            <button
              type="button"
              onClick={() => setViewMode("plan_view")}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                viewMode === "plan_view"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Tampak Atas
            </button>
          </div>
        </div>
      </div>

      {viewMode === "cross_section" ? (
        /* ==============================================================
         * TAMPILAN 1: POTONGAN MELINTANG TEKNIS (TRUE CROSS-SECTION)
         * ============================================================== */
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label={`Potongan melintang teknis jalan tipe ${roadType}`}
          className="h-auto w-full rounded-lg border border-slate-100 bg-gradient-to-b from-sky-50/50 via-white to-slate-50"
        >
          <defs>
            <pattern
              id="earthHatch"
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="10" stroke="#cbd5e1" strokeWidth="1.5" />
            </pattern>
            <pattern
              id="baseHatch"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="0.9" fill="#94a3b8" />
              <circle cx="5" cy="4.5" r="0.8" fill="#cbd5e1" />
            </pattern>
          </defs>

          {/* Siluet latar alinyemen (khusus Jalan Luar Kota) */}
          {terrain === "bukit" && (
            <path
              d={`M 0 ${surfaceY} Q 160 88 330 120 T ${svgWidth} ${surfaceY} L ${svgWidth} ${surfaceY + 20} L 0 ${surfaceY + 20} Z`}
              fill="#ecfdf5"
              opacity="0.7"
            />
          )}
          {terrain === "gunung" && (
            <path
              d={`M 0 ${surfaceY} L 120 76 L 235 122 L 395 62 L 545 118 L ${svgWidth} 92 L ${svgWidth} ${surfaceY + 20} L 0 ${surfaceY + 20} Z`}
              fill="#e2e8f0"
              opacity="0.45"
            />
          )}

          {/* Garis dimensi total jalur di bagian atas */}
          <line
            x1={leftCarriagewayX}
            y1={28}
            x2={rightSideX}
            y2={28}
            stroke="#1d4ed8"
            strokeWidth="1.5"
          />
          <line
            x1={leftCarriagewayX}
            y1={22}
            x2={leftCarriagewayX}
            y2={35}
            stroke="#1d4ed8"
            strokeWidth="1.5"
          />
          <line
            x1={rightSideX}
            y1={22}
            x2={rightSideX}
            y2={35}
            stroke="#1d4ed8"
            strokeWidth="1.5"
          />
          <text
            x={(leftCarriagewayX + rightSideX) / 2}
            y={20}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#1e40af"
          >
            {isDivided
              ? `Lebar Jalur Efektif: 2 × (${leftLanesCount} × ${formatIdNumber(laneWidthM, 2)} m) + Median`
              : `Lebar Jalur Lalu Lintas Total: ${formatIdNumber(totalCarriagewayM, 2)} m (${totalPhysicalLanes} lajur)`}
          </text>

          {/* Garis bantu vertikal batas tepi & lajur */}
          <line
            x1={leftCarriagewayX}
            y1={36}
            x2={leftCarriagewayX}
            y2={surfaceY}
            stroke="#93c5fd"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <line
            x1={rightSideX}
            y1={36}
            x2={rightSideX}
            y2={surfaceY}
            stroke="#93c5fd"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Tanah dasar (subgrade) di bawah keseluruhan penampang */}
          <rect
            x={10}
            y={groundY}
            width={svgWidth - 20}
            height={16}
            fill="url(#earthHatch)"
            stroke="#cbd5e1"
            strokeWidth="1"
          />

          {/* Sisi Kiri: Bahu + Saluran Tepi ATAU Kereb + Trotoar + Penghalang */}
          {sideType === "bahu" ? (
            <g>
              {/* Saluran drainase trapesium kiri */}
              <polygon
                points={`12,${surfaceY + 4} ${leftSideX - 18},${surfaceY + 4} ${leftSideX - 12},${groundY} ${leftSideX},${groundY} ${leftSideX},${surfaceY + 3} 12,${surfaceY + 3}`}
                fill="#e0f2fe"
                stroke="#7dd3fc"
                strokeWidth="1"
              />
              {/* Bahu jalan kiri (sedikit miring keluar) */}
              <polygon
                points={`${leftSideX},${surfaceY + 3} ${leftCarriagewayX},${surfaceY} ${leftCarriagewayX},${groundY} ${leftSideX},${groundY}`}
                fill="#cbd5e1"
                stroke="#64748b"
                strokeWidth="1"
              />
              <text
                x={leftSideX - 14}
                y={surfaceY - 4}
                textAnchor="end"
                fontSize="8.5"
                fill="#0284c7"
              >
                Saluran
              </text>
            </g>
          ) : (
            <g>
              {/* Trotoar meninggi kiri */}
              <rect
                x={12}
                y={surfaceY - curbRise}
                width={leftCarriagewayX - 12}
                height={curbRise + asphaltThickness + baseThickness}
                fill="#e2e8f0"
                stroke="#64748b"
                strokeWidth="1"
              />
              {/* Kanstin / Kereb kiri */}
              <rect
                x={leftCarriagewayX - 6}
                y={surfaceY - curbRise}
                width={6}
                height={curbRise + asphaltThickness}
                fill="#94a3b8"
                stroke="#475569"
                strokeWidth="1"
              />
              {/* Objek penghalang (tiang/dinding pada jarak Lkp dari kereb) */}
              <rect
                x={leftSideX - 5}
                y={surfaceY - curbRise - 48}
                width={5}
                height={48}
                fill="#64748b"
              />
              <circle
                cx={leftSideX - 2.5}
                cy={surfaceY - curbRise - 50}
                r={4}
                fill="#94a3b8"
              />
              <text
                x={leftSideX - 7}
                y={surfaceY - curbRise - 28}
                textAnchor="end"
                fontSize="8.5"
                fill="#475569"
              >
                Penghalang
              </text>
            </g>
          )}

          {/* Sisi Kanan: Bahu + Saluran Tepi ATAU Kereb + Trotoar + Penghalang */}
          {sideType === "bahu" ? (
            <g>
              <polygon
                points={`${rightSideX},${surfaceY} ${outerRightX},${surfaceY + 3} ${outerRightX},${groundY} ${rightSideX},${groundY}`}
                fill="#cbd5e1"
                stroke="#64748b"
                strokeWidth="1"
              />
              <polygon
                points={`${outerRightX},${surfaceY + 3} ${outerRightX + 12},${groundY} ${outerRightX + 18},${surfaceY + 4} ${svgWidth - 12},${surfaceY + 4} ${svgWidth - 12},${groundY} ${outerRightX},${groundY}`}
                fill="#e0f2fe"
                stroke="#7dd3fc"
                strokeWidth="1"
              />
              <text
                x={outerRightX + 14}
                y={surfaceY - 4}
                textAnchor="start"
                fontSize="8.5"
                fill="#0284c7"
              >
                Saluran
              </text>
            </g>
          ) : (
            <g>
              <rect
                x={rightSideX}
                y={surfaceY - curbRise}
                width={svgWidth - 12 - rightSideX}
                height={curbRise + asphaltThickness + baseThickness}
                fill="#e2e8f0"
                stroke="#64748b"
                strokeWidth="1"
              />
              <rect
                x={rightSideX}
                y={surfaceY - curbRise}
                width={6}
                height={curbRise + asphaltThickness}
                fill="#94a3b8"
                stroke="#475569"
                strokeWidth="1"
              />
              <rect
                x={outerRightX}
                y={surfaceY - curbRise - 48}
                width={5}
                height={48}
                fill="#64748b"
              />
              <circle
                cx={outerRightX + 2.5}
                cy={surfaceY - curbRise - 50}
                r={4}
                fill="#94a3b8"
              />
              <text
                x={outerRightX + 8}
                y={surfaceY - curbRise - 28}
                textAnchor="start"
                fontSize="8.5"
                fill="#475569"
              >
                Penghalang
              </text>
            </g>
          )}

          {/* Badan Jalan Kiri / Utama (Pondasi + Lapisan Aspal dengan camber halus) */}
          <rect
            x={leftCarriagewayX}
            y={surfaceY + asphaltThickness}
            width={leftCarriagewayW}
            height={baseThickness}
            fill="url(#baseHatch)"
            stroke="#94a3b8"
            strokeWidth="1"
          />
          <polygon
            points={
              isDivided
                ? `${leftCarriagewayX},${surfaceY} ${medianX},${surfaceY - 3} ${medianX},${surfaceY + asphaltThickness} ${leftCarriagewayX},${surfaceY + asphaltThickness}`
                : `${leftCarriagewayX},${surfaceY} ${(leftCarriagewayX + rightSideX) / 2},${surfaceY - 3} ${rightSideX},${surfaceY} ${rightSideX},${surfaceY + asphaltThickness} ${leftCarriagewayX},${surfaceY + asphaltThickness}`
            }
            fill="#334155"
            stroke="#1e293b"
            strokeWidth="1"
          />

          {/* Siluet kendaraan & pembatas lajur Kiri / Utama */}
          {Array.from({ length: leftLanesCount }).map((_, idx) => {
            const x = leftCarriagewayX + idx * lanePx;
            const centerX = x + lanePx / 2;
            const isFacingViewer = isOneWay
              ? true
              : isDivided
                ? true
                : idx < halfUndivided;

            return (
              <g key={`cs-left-${idx}`}>
                {idx > 0 && (
                  <line
                    x1={x}
                    y1={surfaceY - 46}
                    x2={x}
                    y2={surfaceY}
                    stroke="#cbd5e1"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}
                {isFacingViewer ? (
                  <CarFrontSilhouette x={centerX} y={surfaceY - 2} scale={carScale} />
                ) : (
                  <CarRearSilhouette x={centerX} y={surfaceY - 2} scale={carScale} />
                )}
                {/* Label lajur & lebar per lajur */}
                <text
                  x={centerX}
                  y={surfaceY - 40}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill={isFacingViewer ? "#1d4ed8" : "#475569"}
                >
                  {isFacingViewer ? "⊙" : "⊗"} L{idx + 1}
                </text>
                <text
                  x={centerX}
                  y={surfaceY - 29}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#64748b"
                >
                  {formatIdNumber(laneWidthM, 2)} m
                </text>
              </g>
            );
          })}

          {/* Median Meninggi (khusus jalan terbagi) */}
          {isDivided && (
            <g>
              <rect
                x={medianX}
                y={surfaceY - 12}
                width={medianPx}
                height={12 + asphaltThickness + baseThickness}
                fill="#dcfce7"
                stroke="#15803d"
                strokeWidth="1.2"
              />
              {/* Kanstin kiri-kanan median */}
              <rect x={medianX} y={surfaceY - 12} width={3} height={14} fill="#64748b" />
              <rect
                x={medianX + medianPx - 3}
                y={surfaceY - 12}
                width={3}
                height={14}
                fill="#64748b"
              />
              {/* Tanaman hias / pohon kecil di median */}
              <line
                x1={medianX + medianPx / 2}
                y1={surfaceY - 12}
                x2={medianX + medianPx / 2}
                y2={surfaceY - 28}
                stroke="#78350f"
                strokeWidth="2"
              />
              <circle
                cx={medianX + medianPx / 2}
                cy={surfaceY - 32}
                r={8}
                fill="#22c55e"
                opacity="0.85"
              />
              <text
                x={medianX + medianPx / 2}
                y={surfaceY - 45}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#15803d"
              >
                Median
              </text>
            </g>
          )}

          {/* Badan Jalan Kanan (khusus jalan terbagi) */}
          {isDivided && (
            <g>
              <rect
                x={rightCarriagewayX}
                y={surfaceY + asphaltThickness}
                width={rightCarriagewayW}
                height={baseThickness}
                fill="url(#baseHatch)"
                stroke="#94a3b8"
                strokeWidth="1"
              />
              <polygon
                points={`${rightCarriagewayX},${surfaceY - 3} ${rightSideX},${surfaceY} ${rightSideX},${surfaceY + asphaltThickness} ${rightCarriagewayX},${surfaceY + asphaltThickness}`}
                fill="#334155"
                stroke="#1e293b"
                strokeWidth="1"
              />
              {Array.from({ length: rightLanesCount }).map((_, idx) => {
                const x = rightCarriagewayX + idx * lanePx;
                const centerX = x + lanePx / 2;
                return (
                  <g key={`cs-right-${idx}`}>
                    {idx > 0 && (
                      <line
                        x1={x}
                        y1={surfaceY - 46}
                        x2={x}
                        y2={surfaceY}
                        stroke="#cbd5e1"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                    )}
                    <CarRearSilhouette x={centerX} y={surfaceY - 2} scale={carScale} />
                    <text
                      x={centerX}
                      y={surfaceY - 40}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#475569"
                    >
                      ⊗ L{idx + 1}
                    </text>
                    <text
                      x={centerX}
                      y={surfaceY - 29}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#64748b"
                    >
                      {formatIdNumber(laneWidthM, 2)} m
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Dimensi Bawah (Sisi Kiri, Jalur, Sisi Kanan) */}
          <g transform={`translate(0, ${groundY + 28})`}>
            {/* Sisi kiri */}
            <line x1={leftSideX} y1={0} x2={leftCarriagewayX} y2={0} stroke="#475569" strokeWidth="1.2" />
            <line x1={leftSideX} y1={-4} x2={leftSideX} y2={4} stroke="#475569" strokeWidth="1.2" />
            <line x1={leftCarriagewayX} y1={-4} x2={leftCarriagewayX} y2={4} stroke="#475569" strokeWidth="1.2" />
            <text
              x={leftSideX + sidePx / 2}
              y={14}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill="#334155"
            >
              {sideShortLabel}
            </text>
            <text
              x={leftSideX + sidePx / 2}
              y={25}
              textAnchor="middle"
              fontSize="9.5"
              fill="#64748b"
            >
              {formatIdNumber(safeSideWidthM, 2)} m
            </text>

            {/* Jalur kiri / utama */}
            <line x1={leftCarriagewayX} y1={0} x2={leftCarriagewayX + leftCarriagewayW} y2={0} stroke="#1d4ed8" strokeWidth="1.4" />
            <text
              x={leftCarriagewayX + leftCarriagewayW / 2}
              y={14}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#0f172a"
            >
              {isDivided
                ? `Arah 1 (${formatIdNumber(leftLanesCount * laneWidthM, 2)} m)`
                : isOneWay
                  ? `Satu Arah (${formatIdNumber(totalCarriagewayM, 2)} m)`
                  : `Jalur 2 Arah (${formatIdNumber(totalCarriagewayM, 2)} m)`}
            </text>

            {/* Jalur kanan jika terbagi */}
            {isDivided && (
              <>
                <line x1={rightCarriagewayX} y1={0} x2={rightSideX} y2={0} stroke="#1d4ed8" strokeWidth="1.4" />
                <text
                  x={rightCarriagewayX + rightCarriagewayW / 2}
                  y={14}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  Arah 2 ({formatIdNumber(rightLanesCount * laneWidthM, 2)} m)
                </text>
              </>
            )}

            {/* Sisi kanan */}
            <line x1={rightSideX} y1={0} x2={outerRightX} y2={0} stroke="#475569" strokeWidth="1.2" />
            <line x1={rightSideX} y1={-4} x2={rightSideX} y2={4} stroke="#475569" strokeWidth="1.2" />
            <line x1={outerRightX} y1={-4} x2={outerRightX} y2={4} stroke="#475569" strokeWidth="1.2" />
            <text
              x={rightSideX + sidePx / 2}
              y={14}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill="#334155"
            >
              {sideShortLabel}
            </text>
            <text
              x={rightSideX + sidePx / 2}
              y={25}
              textAnchor="middle"
              fontSize="9.5"
              fill="#64748b"
            >
              {formatIdNumber(safeSideWidthM, 2)} m
            </text>
          </g>

          {/* Legenda arah di paling bawah */}
          <text
            x={svgWidth / 2}
            y={svgHeight - 8}
            textAnchor="middle"
            fontSize="9.5"
            fill="#64748b"
          >
            Potongan Melintang Teknis • ⊙ Menuju pembaca (tampak depan) • ⊗
            Menjauhi pembaca (tampak belakang)
          </text>
        </svg>
      ) : (
        /* ==============================================================
         * TAMPILAN 2: TAMPAK ATAS / DENAH LAJUR (PLAN VIEW)
         * ============================================================== */
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label={`Tampak atas denah lajur jalan tipe ${roadType}`}
          className="h-auto w-full rounded-lg border border-slate-100 bg-slate-50"
        >
          <defs>
            <pattern
              id="planShoulderHatch"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="8" stroke="#cbd5e1" strokeWidth="2" />
            </pattern>
          </defs>

          {/* Dimensi atas */}
          <line
            x1={leftCarriagewayX}
            y1={28}
            x2={rightSideX}
            y2={28}
            stroke="#1d4ed8"
            strokeWidth="1.5"
          />
          <line x1={leftCarriagewayX} y1={22} x2={leftCarriagewayX} y2={34} stroke="#1d4ed8" strokeWidth="1.5" />
          <line x1={rightSideX} y1={22} x2={rightSideX} y2={34} stroke="#1d4ed8" strokeWidth="1.5" />
          <text
            x={(leftCarriagewayX + rightSideX) / 2}
            y={20}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#1e40af"
          >
            {isDivided
              ? `2 × (${leftLanesCount} lajur × ${formatIdNumber(laneWidthM, 2)} m) + Median`
              : `Lebar Jalur Lalu Lintas: ${formatIdNumber(totalCarriagewayM, 2)} m`}
          </text>

          {/* Sisi kiri */}
          <rect
            x={leftSideX}
            y={planTopY}
            width={sidePx}
            height={planRoadH}
            fill={sideType === "kereb" ? "#e2e8f0" : "url(#planShoulderHatch)"}
            stroke="#94a3b8"
            strokeWidth="1"
          />
          {sideType === "kereb" && (
            <rect x={leftCarriagewayX - 4} y={planTopY} width={4} height={planRoadH} fill="#64748b" />
          )}

          {/* Perkerasan kiri / utama */}
          <rect
            x={leftCarriagewayX}
            y={planTopY}
            width={leftCarriagewayW}
            height={planRoadH}
            fill="#334155"
          />

          {Array.from({ length: leftLanesCount }).map((_, idx) => {
            const x = leftCarriagewayX + idx * lanePx;
            const centerX = x + lanePx / 2;
            const centerY = planTopY + planRoadH / 2;
            const isCenterDivider = !isDivided && !isOneWay && idx === halfUndivided;
            const pointsUp = isOneWay ? true : isDivided ? true : idx < halfUndivided;

            return (
              <g key={`pv-left-${idx}`}>
                {idx > 0 && (
                  <>
                    {isCenterDivider && doubleCenterLine ? (
                      <>
                        <line x1={x - 2} y1={planTopY + 4} x2={x - 2} y2={planBottomY - 4} stroke="#facc15" strokeWidth="1.8" />
                        <line x1={x + 2} y1={planTopY + 4} x2={x + 2} y2={planBottomY - 4} stroke="#facc15" strokeWidth="1.8" />
                      </>
                    ) : (
                      <line
                        x1={x}
                        y1={planTopY + 6}
                        x2={x}
                        y2={planBottomY - 6}
                        stroke={isCenterDivider ? "#facc15" : "#f8fafc"}
                        strokeWidth={isCenterDivider ? "2" : "1.5"}
                        strokeDasharray={isCenterDivider ? "8 6" : "6 6"}
                      />
                    )}
                  </>
                )}
                <g transform={`translate(${centerX}, ${centerY}) ${pointsUp ? "" : "rotate(180)"}`}>
                  <line x1="0" y1="16" x2="0" y2="-13" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
                  <polygon points="0,-19 -6,-8 6,-8" fill="#e2e8f0" />
                </g>
                <text x={centerX} y={planBottomY - 7} textAnchor="middle" fontSize="9.5" fill="#cbd5e1">
                  L{idx + 1}
                </text>
              </g>
            );
          })}

          {/* Median tampak atas */}
          {isDivided && (
            <g>
              <rect
                x={medianX}
                y={planTopY}
                width={medianPx}
                height={planRoadH}
                fill="#dcfce7"
                stroke="#16a34a"
                strokeWidth="1.5"
              />
              <text
                x={medianX + medianPx / 2}
                y={planTopY + planRoadH / 2 + 3}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#15803d"
              >
                M
              </text>
            </g>
          )}

          {/* Perkerasan kanan jika terbagi */}
          {isDivided && (
            <g>
              <rect
                x={rightCarriagewayX}
                y={planTopY}
                width={rightCarriagewayW}
                height={planRoadH}
                fill="#334155"
              />
              {Array.from({ length: rightLanesCount }).map((_, idx) => {
                const x = rightCarriagewayX + idx * lanePx;
                const centerX = x + lanePx / 2;
                const centerY = planTopY + planRoadH / 2;
                return (
                  <g key={`pv-right-${idx}`}>
                    {idx > 0 && (
                      <line
                        x1={x}
                        y1={planTopY + 6}
                        x2={x}
                        y2={planBottomY - 6}
                        stroke="#f8fafc"
                        strokeWidth="1.5"
                        strokeDasharray="6 6"
                      />
                    )}
                    <g transform={`translate(${centerX}, ${centerY}) rotate(180)`}>
                      <line x1="0" y1="16" x2="0" y2="-13" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
                      <polygon points="0,-19 -6,-8 6,-8" fill="#e2e8f0" />
                    </g>
                    <text x={centerX} y={planBottomY - 7} textAnchor="middle" fontSize="9.5" fill="#cbd5e1">
                      L{idx + 1}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Sisi kanan */}
          <rect
            x={rightSideX}
            y={planTopY}
            width={sidePx}
            height={planRoadH}
            fill={sideType === "kereb" ? "#e2e8f0" : "url(#planShoulderHatch)"}
            stroke="#94a3b8"
            strokeWidth="1"
          />
          {sideType === "kereb" && (
            <rect x={rightSideX} y={planTopY} width={4} height={planRoadH} fill="#64748b" />
          )}

          {/* Garis tepi putih */}
          <line x1={leftCarriagewayX + 1.5} y1={planTopY} x2={leftCarriagewayX + 1.5} y2={planBottomY} stroke="#ffffff" strokeWidth="2" />
          <line x1={rightSideX - 1.5} y1={planTopY} x2={rightSideX - 1.5} y2={planBottomY} stroke="#ffffff" strokeWidth="2" />

          {/* Label bawah */}
          <text x={leftSideX + sidePx / 2} y={planBottomY + 24} textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
            {sideShortLabel}
          </text>
          <text x={leftSideX + sidePx / 2} y={planBottomY + 37} textAnchor="middle" fontSize="10" fill="#64748b">
            {formatIdNumber(safeSideWidthM, 2)} m
          </text>

          <text x={leftCarriagewayX + leftCarriagewayW / 2} y={planBottomY + 24} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0f172a">
            {isDivided
              ? `Arah 1 (${formatIdNumber(leftLanesCount * laneWidthM, 2)} m)`
              : isOneWay
                ? `Satu Arah (${formatIdNumber(totalCarriagewayM, 2)} m)`
                : `2 Arah Tak Terbagi (${formatIdNumber(totalCarriagewayM, 2)} m)`}
          </text>

          {isDivided && (
            <>
              <text x={medianX + medianPx / 2} y={planBottomY + 24} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#15803d">
                Median
              </text>
              <text x={rightCarriagewayX + rightCarriagewayW / 2} y={planBottomY + 24} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0f172a">
                Arah 2 ({formatIdNumber(rightLanesCount * laneWidthM, 2)} m)
              </text>
            </>
          )}

          <text x={rightSideX + sidePx / 2} y={planBottomY + 24} textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
            {sideShortLabel}
          </text>
          <text x={rightSideX + sidePx / 2} y={planBottomY + 37} textAnchor="middle" fontSize="10" fill="#64748b">
            {formatIdNumber(safeSideWidthM, 2)} m
          </text>

          <text x={svgWidth / 2} y={svgHeight - 10} textAnchor="middle" fontSize="9.5" fill="#64748b">
            Tampak Atas (Denah Lajur) — Menampilkan garis marka dan arah pergerakan arus kendaraan.
          </text>
        </svg>
      )}
    </div>
  );
}
