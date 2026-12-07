"use client";

import type { AlignmentTerrain, InterurbanRoadGeometryMeta } from "@/lib/pkji2023";
import { RoadSectionDiagram } from "@/components/shared/RoadSectionDiagram";

interface InterurbanCrossSectionSvgProps {
  geometry: InterurbanRoadGeometryMeta;
  shoulderWidthM: number;
  terrain: AlignmentTerrain;
}

export function InterurbanCrossSectionSvg({
  geometry,
  shoulderWidthM,
  terrain,
}: InterurbanCrossSectionSvgProps) {
  return (
    <RoadSectionDiagram
      title="Sketsa Geometrik Jalan Luar Kota"
      roadType={geometry.roadType}
      analysisScopeLabel={geometry.analysisScopeLabel}
      isDivided={geometry.isDivided}
      isOneWay={false}
      totalPhysicalLanes={geometry.totalPhysicalLanes}
      laneWidthM={geometry.laneWidthM}
      sideType="bahu"
      sideWidthM={shoulderWidthM}
      terrain={terrain}
      doubleCenterLine={geometry.roadType === "4/2-TT"}
    />
  );
}
