"use client";

import { formatIdNumber, type RoadSideType, type UrbanRoadGeometryMeta } from "@/lib/pkji2023";

interface CrossSectionSvgProps {
  geometry: UrbanRoadGeometryMeta;
  sideType: RoadSideType;
  shoulderOrCurbWidthM: number;
}

export function CrossSectionSvg({
  geometry,
  sideType,
  shoulderOrCurbWidthM,
}: CrossSectionSvgProps) {
  const {
    roadType,
    isDivided,
    isOneWay,
    totalPhysicalLanes,
    laneWidthM,
    analysisScopeLabel,
  } = geometry;

  const sideWidthM = Math.max(0, shoulderOrCurbWidthM);
  const medianWidthM = isDivided ? 1.5 : 0;

  // Hitung proporsi visual SVG (viewBox lebar 640, tinggi 210)
  const svgWidth = 640;
  const svgHeight = 210;
  const paddingX = 28;
  const usableWidth = svgWidth - paddingX * 2;

  const visualSideM = Math.max(0.75, Math.min(2.5, sideWidthM || 0.75));
  const visualLaneM = Math.max(2.5, Math.min(4.5, laneWidthM));
  const totalVisualM =
    visualSideM * 2 + totalPhysicalLanes * visualLaneM + medianWidthM;

  const pxPerM = usableWidth / totalVisualM;
  const sidePx = visualSideM * pxPerM;
  const lanePx = visualLaneM * pxPerM;
  const medianPx = medianWidthM * pxPerM;

  const roadTopY = 58;
  const roadHeight = 82;
  const roadBottomY = roadTopY + roadHeight;

  const leftSideX = paddingX;
  const leftLanesCount = isDivided ? totalPhysicalLanes / 2 : totalPhysicalLanes;
  const rightLanesCount = isDivided ? totalPhysicalLanes / 2 : 0;

  const leftCarriagewayX = leftSideX + sidePx;
  const leftCarriagewayW = leftLanesCount * lanePx;
  const medianX = leftCarriagewayX + leftCarriagewayW;
  const rightCarriagewayX = medianX + medianPx;
  const rightCarriagewayW = rightLanesCount * lanePx;
  const rightSideX = rightCarriagewayX + rightCarriagewayW;

  const totalCarriagewayM = totalPhysicalLanes * laneWidthM;
  const sideShortLabel = sideType === "bahu" ? "Bahu" : "Kereb/Trotoar";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Sketsa Potongan Melintang Otomatis
          </h3>
          <p className="text-xs text-slate-500">
            Tipe <span className="font-semibold text-slate-700">{roadType}</span>{" "}
            • {analysisScopeLabel}
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-600">
          <span className="rounded-md bg-slate-100 px-2 py-1">
            {totalPhysicalLanes} Lajur Fisik
          </span>
          <span className="rounded-md bg-blue-50 px-2 py-1 text-blue-700">
            Lebar Lajur ≈ {formatIdNumber(laneWidthM, 2)} m
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        role="img"
        aria-label={`Sketsa potongan melintang jalan tipe ${roadType}`}
        className="h-auto w-full rounded-lg border border-slate-100 bg-slate-50"
      >
        <defs>
          <pattern
            id="shoulderHatch"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke="#cbd5e1"
              strokeWidth="2"
            />
          </pattern>
        </defs>

        {/* Dimensi Lebar Jalur Total di atas */}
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
          y2={34}
          stroke="#1d4ed8"
          strokeWidth="1.5"
        />
        <line
          x1={rightSideX}
          y1={22}
          x2={rightSideX}
          y2={34}
          stroke="#1d4ed8"
          strokeWidth="1.5"
        />
        <text
          x={(leftCarriagewayX + rightSideX) / 2}
          y={20}
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fill="#1e40af"
        >
          {isDivided
            ? `2 × (${leftLanesCount} lajur × ${formatIdNumber(laneWidthM, 2)} m) + Median`
            : `Lebar Jalur Lalu Lintas: ${formatIdNumber(totalCarriagewayM, 2)} m`}
        </text>

        {/* Sisi Kiri (Bahu / Kereb) */}
        <rect
          x={leftSideX}
          y={sideType === "kereb" ? roadTopY - 8 : roadTopY + 4}
          width={sidePx}
          height={sideType === "kereb" ? roadHeight + 4 : roadHeight - 4}
          fill={sideType === "kereb" ? "#e2e8f0" : "url(#shoulderHatch)"}
          stroke="#94a3b8"
          strokeWidth="1"
        />
        {sideType === "kereb" && (
          <rect
            x={leftCarriagewayX - 4}
            y={roadTopY - 8}
            width={4}
            height={roadHeight + 8}
            fill="#64748b"
          />
        )}

        {/* Perkerasan Kiri / Utama */}
        <rect
          x={leftCarriagewayX}
          y={roadTopY}
          width={leftCarriagewayW}
          height={roadHeight}
          fill="#334155"
        />

        {/* Garis marka & panah arah di perkerasan kiri / utama */}
        {Array.from({ length: leftLanesCount }).map((_, idx) => {
          const x = leftCarriagewayX + idx * lanePx;
          const centerX = x + lanePx / 2;
          const centerY = roadTopY + roadHeight / 2;

          // Tentukan arah panah:
          // - 2/2-TT: lajur kiri panah ke atas/kiri (arah 1), lajur kanan panah ke bawah/kanan (arah 2)
          // - Terbagi: sisi kiri panah ke atas (arah A), sisi kanan panah ke bawah (arah B)
          // - Satu arah: semua panah seragam ke atas
          const pointsUp = isOneWay
            ? true
            : isDivided
              ? true
              : idx === 0;

          return (
            <g key={`left-lane-${idx}`}>
              {idx > 0 && (
                <line
                  x1={x}
                  y1={roadTopY + 6}
                  x2={x}
                  y2={roadBottomY - 6}
                  stroke={!isDivided && !isOneWay ? "#facc15" : "#f8fafc"}
                  strokeWidth={!isDivided && !isOneWay ? "2" : "1.5"}
                  strokeDasharray={!isDivided && !isOneWay ? "8 6" : "6 6"}
                />
              )}
              {/* Panah arah lalu lintas */}
              <g
                transform={`translate(${centerX}, ${centerY}) ${
                  pointsUp ? "" : "rotate(180)"
                }`}
              >
                <line
                  x1="0"
                  y1="14"
                  x2="0"
                  y2="-12"
                  stroke="#e2e8f0"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <polygon points="0,-17 -6,-7 6,-7" fill="#e2e8f0" />
              </g>
              <text
                x={centerX}
                y={roadBottomY - 6}
                textAnchor="middle"
                fontSize="9.5"
                fill="#cbd5e1"
              >
                L{idx + 1}
              </text>
            </g>
          );
        })}

        {/* Median (khusus jalan terbagi) */}
        {isDivided && (
          <g>
            <rect
              x={medianX}
              y={roadTopY - 6}
              width={medianPx}
              height={roadHeight + 6}
              fill="#dcfce7"
              stroke="#16a34a"
              strokeWidth="1.5"
            />
            <text
              x={medianX + medianPx / 2}
              y={roadTopY + roadHeight / 2 + 3}
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="#15803d"
            >
              M
            </text>
          </g>
        )}

        {/* Perkerasan Kanan (khusus jalan terbagi) */}
        {isDivided && (
          <g>
            <rect
              x={rightCarriagewayX}
              y={roadTopY}
              width={rightCarriagewayW}
              height={roadHeight}
              fill="#334155"
            />
            {Array.from({ length: rightLanesCount }).map((_, idx) => {
              const x = rightCarriagewayX + idx * lanePx;
              const centerX = x + lanePx / 2;
              const centerY = roadTopY + roadHeight / 2;

              return (
                <g key={`right-lane-${idx}`}>
                  {idx > 0 && (
                    <line
                      x1={x}
                      y1={roadTopY + 6}
                      x2={x}
                      y2={roadBottomY - 6}
                      stroke="#f8fafc"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                    />
                  )}
                  <g transform={`translate(${centerX}, ${centerY}) rotate(180)`}>
                    <line
                      x1="0"
                      y1="14"
                      x2="0"
                      y2="-12"
                      stroke="#e2e8f0"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <polygon points="0,-17 -6,-7 6,-7" fill="#e2e8f0" />
                  </g>
                  <text
                    x={centerX}
                    y={roadBottomY - 6}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="#cbd5e1"
                  >
                    L{idx + 1}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* Sisi Kanan (Bahu / Kereb) */}
        <rect
          x={rightSideX}
          y={sideType === "kereb" ? roadTopY - 8 : roadTopY + 4}
          width={sidePx}
          height={sideType === "kereb" ? roadHeight + 4 : roadHeight - 4}
          fill={sideType === "kereb" ? "#e2e8f0" : "url(#shoulderHatch)"}
          stroke="#94a3b8"
          strokeWidth="1"
        />
        {sideType === "kereb" && (
          <rect
            x={rightSideX}
            y={roadTopY - 8}
            width={4}
            height={roadHeight + 8}
            fill="#64748b"
          />
        )}

        {/* Garis tepi putih */}
        <line
          x1={leftCarriagewayX + 1.5}
          y1={roadTopY}
          x2={leftCarriagewayX + 1.5}
          y2={roadBottomY}
          stroke="#ffffff"
          strokeWidth="2"
        />
        <line
          x1={rightSideX - 1.5}
          y1={roadTopY}
          x2={rightSideX - 1.5}
          y2={roadBottomY}
          stroke="#ffffff"
          strokeWidth="2"
        />

        {/* Label dimensi bawah */}
        {/* Sisi kiri */}
        <text
          x={leftSideX + sidePx / 2}
          y={roadBottomY + 22}
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="#475569"
        >
          {sideShortLabel}
        </text>
        <text
          x={leftSideX + sidePx / 2}
          y={roadBottomY + 35}
          textAnchor="middle"
          fontSize="10"
          fill="#64748b"
        >
          {formatIdNumber(sideWidthM, 2)} m
        </text>

        {/* Jalur kiri / utama */}
        <text
          x={leftCarriagewayX + leftCarriagewayW / 2}
          y={roadBottomY + 22}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="600"
          fill="#0f172a"
        >
          {isDivided
            ? `Arah 1 (${formatIdNumber(leftLanesCount * laneWidthM, 2)} m)`
            : isOneWay
              ? `Satu Arah (${formatIdNumber(totalCarriagewayM, 2)} m)`
              : `2 Arah Tak Terbagi (${formatIdNumber(totalCarriagewayM, 2)} m)`}
        </text>

        {/* Median label */}
        {isDivided && (
          <text
            x={medianX + medianPx / 2}
            y={roadBottomY + 22}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fill="#15803d"
          >
            Median
          </text>
        )}

        {/* Jalur kanan */}
        {isDivided && (
          <text
            x={rightCarriagewayX + rightCarriagewayW / 2}
            y={roadBottomY + 22}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="#0f172a"
          >
            Arah 2 ({formatIdNumber(rightLanesCount * laneWidthM, 2)} m)
          </text>
        )}

        {/* Sisi kanan */}
        <text
          x={rightSideX + sidePx / 2}
          y={roadBottomY + 22}
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="#475569"
        >
          {sideShortLabel}
        </text>
        <text
          x={rightSideX + sidePx / 2}
          y={roadBottomY + 35}
          textAnchor="middle"
          fontSize="10"
          fill="#64748b"
        >
          {formatIdNumber(sideWidthM, 2)} m
        </text>

        {/* Keterangan arah bawah */}
        <text
          x={svgWidth / 2}
          y={svgHeight - 10}
          textAnchor="middle"
          fontSize="9.5"
          fill="#64748b"
        >
          Sketsa skematis (proporsional terhadap jumlah lajur, median, dan{" "}
          {sideType === "bahu" ? "lebar bahu efektif Lbe" : "jarak kereb-penghalang Lkp"}).
        </text>
      </svg>
    </div>
  );
}
