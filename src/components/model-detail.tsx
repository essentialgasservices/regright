import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  ExternalLink,
  MessageSquarePlus,
} from "lucide-react";
import type { FieldNote, RegulatorModel } from "../data";
import { EGS_BRAND } from "../lib/brand";
import { getNotesForModel } from "../lib/notes-client";
import { findCrossReferences, formatBtu, STAGE_LABELS } from "../lib/regulators";
import { AddFieldNoteModal, FieldNotesList } from "./field-notes-section";
import { RegulatorSvg } from "./regulator-svg";

interface ModelDetailProps {
  model: RegulatorModel;
  allNotes: FieldNote[];
  onBack: () => void;
  onSelectModel: (model: RegulatorModel) => void;
  onNotesChanged: () => void;
}

export function ModelDetail({
  model,
  allNotes,
  onBack,
  onSelectModel,
  onNotesChanged,
}: ModelDetailProps) {
  const [showAddNote, setShowAddNote] = useState(false);
  const modelNotes = getNotesForModel(allNotes, model);
  const crossRefs = findCrossReferences(model);

  return (
    <div className="space-y-5" data-testid="model-detail-view">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          data-testid="back-to-browse-btn"
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-[#0a1f44] hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to list
        </button>

        <button
          type="button"
          onClick={() => setShowAddNote(true)}
          data-testid="open-add-note-btn"
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#e8820c] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#d17208]"
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          Add Field Note
        </button>
      </div>

      {/* Header card with drawing + key specs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          <div className="md:col-span-5">
            <RegulatorSvg
              family={model.svgFamily}
              accent={model.svgAccent}
              label={`${model.brandName} ${model.name}`}
              className="h-44 w-full"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={model.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0a1f44] hover:bg-slate-100"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-[#e8820c]" aria-hidden="true" />
                <span>Spec source</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={model.catalogUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0a1f44] px-3 py-2 text-xs font-bold text-white hover:bg-[#132f63]"
              >
                <span>Maker photos &amp; catalog</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">Source: {model.sourceLabel}</p>
          </div>

          <div className="md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#0a1f44] px-2.5 py-1 text-xs font-bold text-white">
                {model.brandName}
              </span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {model.designType}
              </span>
              {model.gasTypes.map((g) => (
                <span
                  key={g}
                  className="rounded-md bg-orange-100 px-2 py-1 text-xs font-bold text-[#9a4e00]"
                >
                  {g}
                </span>
              ))}
              {model.stages.map((s) => (
                <span
                  key={s}
                  className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-[#0a1f44]"
                >
                  {STAGE_LABELS[s]}
                </span>
              ))}
            </div>

            <h2 className="mt-2 font-display text-2xl font-bold text-[#0a1f44] sm:text-3xl">
              {model.name}
            </h2>
            <p className="text-sm font-medium text-slate-500">{model.family}</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{model.summary}</p>

            <dl className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Inlet Pressure</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">{model.inletPressureLabel}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Outlet Pressure</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">{model.outletPressureLabel}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Capacity</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">{model.capacitySummary}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Connections &amp; Vent</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                  {model.connections} • Vent: {model.ventSize}
                </dd>
              </div>
            </dl>

            {model.ventOptions && (
              <p className="mt-3 text-xs text-slate-600">
                <strong>Vent / Relief Options:</strong> {model.ventOptions}
              </p>
            )}
            {model.approvals && (
              <p className="mt-1 text-xs text-slate-600">
                <strong>Approvals:</strong> {model.approvals}
              </p>
            )}
          </div>
        </div>

        {/* Verification banner */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#e8820c]" aria-hidden="true" />
          <p>{EGS_BRAND.referenceDisclaimer}</p>
        </div>
      </div>

      {/* EGS Field Notes (clearly separated from manufacturer specs) */}
      <FieldNotesList
        notes={modelNotes}
        heading={`EGS Field Notes — ${model.name}`}
        emptyText="No EGS field notes for this model yet. Tap 'Add Field Note' above if you run into something in the field."
        onNotesChanged={onNotesChanged}
      />

      {/* Spring Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <h3 className="font-display text-lg font-bold text-[#0a1f44]">
          Outlet Range &amp; Spring Chart
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Spring Color</th>
                <th className="py-2 pr-3">Outlet Range</th>
                <th className="py-2 pr-3">Part Number</th>
                <th className="py-2">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {model.springs.map((s, idx) => (
                <tr key={`${s.color}-${idx}`}>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-slate-400"
                        style={{ backgroundColor: s.colorHex || "#94a3b8" }}
                        aria-hidden="true"
                      />
                      {s.color}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">{s.range}</td>
                  <td className="py-2.5 pr-3 font-mono text-xs text-slate-700">
                    {s.partNumber || "See catalog"}
                  </td>
                  <td className="py-2.5 text-xs text-slate-600">{s.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Orifice Max Inlet Pressure */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <h3 className="font-display text-lg font-bold text-[#0a1f44]">
          Orifice Sizing &amp; Max Inlet Pressure
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[380px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Orifice Size</th>
                <th className="py-2 pr-3">Max Inlet Pressure</th>
                <th className="py-2">Part Number</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {model.orifices.map((o, idx) => (
                <tr key={`${o.size}-${idx}`}>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">{o.size}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">{o.maxInletPsig} psig</td>
                  <td className="py-2.5 font-mono text-xs text-slate-700">
                    {o.partNumber || "See catalog"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Orifice vs Inlet vs Capacity Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <h3 className="font-display text-lg font-bold text-[#0a1f44]">
          Inlet Pressure vs. Capacity Table
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Capacities depend on inlet pressure, outlet setpoint, and orifice size. Always confirm exact drop on the linked spec sheet.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Inlet (psig)</th>
                <th className="py-2 pr-3">Outlet / Config</th>
                <th className="py-2 pr-3">Orifice</th>
                <th className="py-2 pr-3">NG Capacity</th>
                <th className="py-2">LP Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {model.capacityTable.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">{row.inletPsig} psig</td>
                  <td className="py-2.5 pr-3 text-slate-800">
                    {row.outletLabel}
                    {row.notes && <div className="text-xs text-slate-500">{row.notes}</div>}
                  </td>
                  <td className="py-2.5 pr-3 text-slate-700">{row.orificeSize || "—"}</td>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">
                    {row.ngBtuHr ? formatBtu(row.ngBtuHr) : "—"}
                  </td>
                  <td className="py-2.5 font-semibold text-slate-900">
                    {row.lpBtuHr ? formatBtu(row.lpBtuHr) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {model.fieldHighlights.length > 0 && (
          <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Manufacturer Spec Highlights
            </h4>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {model.fieldHighlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Inline Cross-Reference */}
      {crossRefs.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5 text-[#e8820c]" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#0a1f44]">
              Comparable Models Across Other Brands
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Verify pipe connections, face-to-face dimensions, orifice rating, relief capacity, and vent sizing before substituting.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {crossRefs.map(({ model: alt, reasons }) => {
              const altNotes = getNotesForModel(allNotes, alt);
              return (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => onSelectModel(alt)}
                  className="flex min-h-[44px] cursor-pointer flex-col items-start rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:border-[#e8820c] hover:bg-white"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase text-[#e8820c]">{alt.brandName}</span>
                    {altNotes.length > 0 && (
                      <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                        {altNotes.length} EGS {altNotes.length === 1 ? "Note" : "Notes"}
                      </span>
                    )}
                  </div>
                  <span className="mt-0.5 text-base font-bold text-[#0a1f44]">{alt.name}</span>
                  <span className="mt-1 text-xs text-slate-600">{alt.capacitySummary}</span>
                  <span className="mt-1.5 text-[11px] text-slate-500">{reasons.join(" • ")}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {showAddNote && (
        <AddFieldNoteModal
          model={model}
          onClose={() => setShowAddNote(false)}
          onSaved={onNotesChanged}
        />
      )}
    </div>
  );
}
