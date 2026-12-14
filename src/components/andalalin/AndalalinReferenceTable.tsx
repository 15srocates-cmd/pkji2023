import {
  ANDALALIN_DOCUMENTS,
  ANDALALIN_GROUPS,
  type AndalalinCategory,
  type AndalalinType,
} from "@/lib/andalalin";

const CATEGORY_LABELS: Record<AndalalinCategory, string> = {
  tinggi: "Tinggi",
  sedang: "Sedang",
  rendah: "Rendah",
};

const CATEGORY_ORDER: readonly AndalalinCategory[] = ["tinggi", "sedang", "rendah"];

const TRIP_SIZE_TEXT =
  "≥1.500/jam atau >10.000/hari; ≥500/jam atau ≥3.000/hari; ≥100/jam atau ≥700/hari";

function documentSummary(categories: readonly AndalalinCategory[]): string {
  return CATEGORY_ORDER.filter((category) => categories.includes(category))
    .map(
      (category) =>
        `${CATEGORY_LABELS[category]} → ${ANDALALIN_DOCUMENTS[category].label}`
    )
    .join("; ");
}

function sizeText(type: AndalalinType): string | string[] {
  if (type.kind === "fixed") return type.sizeDescription;
  if (type.kind === "trip") return TRIP_SIZE_TEXT;
  return type.metric.bands.map(
    (band) => `${band.label} — ${CATEGORY_LABELS[band.category]}`
  );
}

function typeDocuments(type: AndalalinType): string {
  if (type.kind === "fixed") {
    return `${CATEGORY_LABELS[type.fixedCategory]} → ${ANDALALIN_DOCUMENTS[type.fixedCategory].label}`;
  }
  if (type.kind === "trip") return documentSummary(CATEGORY_ORDER);
  return documentSummary(type.metric.bands.map((band) => band.category));
}

export function AndalalinReferenceTable() {
  return (
    <div className="mt-4 space-y-6">
      {ANDALALIN_GROUPS.map((group) => (
        <section key={group.id}>
          <h3 className="text-sm font-bold text-slate-900">{group.label}</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-2 align-top">
                    Jenis rencana pembangunan
                  </th>
                  <th className="px-3 py-2 align-top">Ukuran / kriteria</th>
                  <th className="px-3 py-2 align-top">Kategori &amp; dokumen</th>
                  <th className="px-3 py-2 align-top">Hlm.</th>
                </tr>
              </thead>
              <tbody>
                {group.types.map((type) => {
                  const size = sizeText(type);
                  return (
                    <tr key={type.id} className="border-b border-slate-100">
                      <td className="px-3 py-2 align-top font-semibold text-slate-900">
                        {type.label}
                      </td>
                      <td className="px-3 py-2 align-top text-slate-600">
                        {typeof size === "string" ? (
                          size
                        ) : (
                          size.map((line) => (
                            <span key={line} className="block">
                              {line}
                            </span>
                          ))
                        )}
                      </td>
                      <td className="px-3 py-2 align-top text-slate-600">
                        {typeDocuments(type)}
                      </td>
                      <td className="px-3 py-2 align-top font-mono text-slate-500">
                        {type.page}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
