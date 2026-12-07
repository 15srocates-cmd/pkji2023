"use client";

import type { RoadSideType, UrbanRoadGeometryMeta } from "@/lib/pkji2023";
import { RoadSectionDiagram } from "@/components/shared/RoadSectionDiagram";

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
  return (
    <RoadSectionDiagram
      title="Sketsa Geometrik Jalan Perkotaan"
      roadType={geometry.roadType}
      analysisScopeLabel={geometry.analysisScopeLabel}
      isDivided={geometry.isDivided}
      isOneWay={geometry.isOneWay}
      totalPhysicalLanes={geometry.totalPhysicalLanes}
      laneWidthM={geometry.laneWidthM}
      sideType={sideType}
      sideWidthM={shoulderOrCurbWidthM}
    />
  );
}
