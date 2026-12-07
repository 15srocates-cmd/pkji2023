export type VerificationState = "draft_unverified" | "verified_pkji_2023";

export interface CalculationStep {
  id: string;
  order: number;
  title: string;
  symbol: string;
  formula: string;
  substitution: string;
  result: string;
  unit: string;
  tableRef?: string;
  notes?: string;
}

export type LosGrade = "A" | "B" | "C" | "D" | "E" | "F";

export interface LosAssessment {
  grade: LosGrade;
  label: string;
  description: string;
  djRangeText: string;
  sourceNote: string;
}

export interface PkjiPerformanceStatus {
  meetsPkjiThreshold: boolean;
  thresholdDj: number;
  label: string;
  recommendation: string;
}
