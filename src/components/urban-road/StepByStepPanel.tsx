import type { CalculationStep } from "@/lib/pkji2023";

interface StepByStepPanelProps {
  steps: CalculationStep[];
}

export function StepByStepPanel({ steps }: StepByStepPanelProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 print-break-inside-avoid">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Rincian Langkah Perhitungan (Step-by-Step)
          </h2>
          <p className="text-xs text-slate-500">
            Transparansi rumus, substitusi angka, dan referensi tabel acuan PKJI
            2023 untuk verifikasi & lampiran laporan.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {steps.map((step) => (
          <div
            key={step.id}
            className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 print-break-inside-avoid"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">
                  {step.order}
                </span>
                <h3 className="text-sm font-semibold text-slate-900">
                  {step.title}
                </h3>
                <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {step.symbol}
                </span>
              </div>
              <div className="text-right font-mono text-sm font-bold text-blue-800">
                {step.result}{" "}
                {step.unit && (
                  <span className="text-xs font-medium text-slate-600">
                    {step.unit}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-2.5 grid gap-1.5 rounded-md border border-slate-200/80 bg-white p-2.5 font-mono text-xs text-slate-700">
              <div>
                <span className="font-sans text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Rumus:{" "}
                </span>
                <span>{step.formula}</span>
              </div>
              <div className="break-words">
                <span className="font-sans text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Substitusi:{" "}
                </span>
                <span className="text-slate-900">{step.substitution}</span>
              </div>
            </div>

            {(step.tableRef || step.notes) && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                {step.tableRef && <span>Acuan: {step.tableRef}</span>}
                {step.notes && (
                  <span className="font-medium text-slate-600">
                    {step.notes}
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
