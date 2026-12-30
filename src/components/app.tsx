import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CloudOff,
  Compass,
  Phone,
  Search,
  Share2,
  SlidersHorizontal,
  Stethoscope,
  Wrench,
} from "lucide-react";
import {
  ALL_MODELS,
  BRANDS,
  DIAGNOSIS_SYMPTOMS,
  type FieldNote,
  type GasType,
  type RegulatorModel,
  type RegulatorStage,
} from "../data";
import { EGS_BRAND } from "../lib/brand";
import {
  fetchSharedNotes,
  flushQueuedNotes,
  getCachedNotes,
  getNotesForModel,
  getNotesForSymptom,
  getQueuedNotes,
} from "../lib/notes-client";
import {
  filterModels,
  findCrossReferences,
  findRegulatorCandidates,
  STAGE_LABELS,
} from "../lib/regulators";
import { FieldNotesList } from "./field-notes-section";
import { InstallButton } from "./install-button";
import { ModelDetail } from "./model-detail";
import { ModelIdentification, ModelPhoto, SeePhotos } from "./model-identity";

type TabId = "browse" | "finder" | "crossref" | "diagnosis";

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>("browse");
  const [selectedModel, setSelectedModel] = useState<RegulatorModel | null>(
    null,
  );

  // Browse filters
  const [brandId, setBrandId] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [gasFilter, setGasFilter] = useState<GasType | "ALL">("ALL");
  const [stageFilter, setStageFilter] = useState<RegulatorStage | "ALL">("ALL");
  const [inletFilter, setInletFilter] = useState("");
  const [outletFilter, setOutletFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Find a regulator inputs
  const [finderGas, setFinderGas] = useState<GasType>("NG");
  const [finderInlet, setFinderInlet] = useState("2");
  const [finderOutlet, setFinderOutlet] = useState("7");
  const [finderOutletUnit, setFinderOutletUnit] = useState<"wc" | "psig">("wc");
  const [finderLoad, setFinderLoad] = useState("400000");
  const [finderLoadUnit, setFinderLoadUnit] = useState<"btuhr" | "cfh">(
    "btuhr",
  );

  // Cross-reference tab
  const [crossRefModelId, setCrossRefModelId] =
    useState<string>("norgas-ngr02");

  // Diagnosis tab
  const [selectedSymptomId, setSelectedSymptomId] = useState<string>(
    DIAGNOSIS_SYMPTOMS[0]!.id,
  );

  // Shared EGS Field Notes state
  const [notes, setNotes] = useState<FieldNote[]>(() => getCachedNotes());
  const [pendingCount, setPendingCount] = useState<number>(
    () => getQueuedNotes().length,
  );
  const [shareCopied, setShareCopied] = useState(false);

  const refreshNotes = useCallback(async () => {
    const flushed = await flushQueuedNotes();
    setPendingCount(flushed.remaining);
    const { notes: latest } = await fetchSharedNotes();
    setNotes(latest);
    setPendingCount(getQueuedNotes().length);
  }, []);

  useEffect(() => {
    void refreshNotes();
    const onOnline = () => {
      void refreshNotes();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [refreshNotes]);

  const filteredModels = useMemo(() => {
    const inletNum = inletFilter.trim() ? Number(inletFilter) : null;
    const outletNum = outletFilter.trim() ? Number(outletFilter) : null;
    return filterModels(ALL_MODELS, {
      brandId,
      query,
      gasType: gasFilter,
      stage: stageFilter,
      inletPsig: inletNum,
      outletWc: outletNum,
    });
  }, [brandId, query, gasFilter, stageFilter, inletFilter, outletFilter]);

  const finderResults = useMemo(() => {
    const inletPsig = Number(finderInlet);
    const outletValue = Number(finderOutlet);
    const loadValue = Number(finderLoad);
    if (
      !Number.isFinite(inletPsig) ||
      inletPsig <= 0 ||
      !Number.isFinite(outletValue) ||
      outletValue <= 0 ||
      !Number.isFinite(loadValue) ||
      loadValue < 0
    ) {
      return [];
    }
    return findRegulatorCandidates({
      gasType: finderGas,
      inletPsig,
      outletValue,
      outletUnit: finderOutletUnit,
      loadValue,
      loadUnit: finderLoadUnit,
    });
  }, [
    finderGas,
    finderInlet,
    finderOutlet,
    finderOutletUnit,
    finderLoad,
    finderLoadUnit,
  ]);

  const crossRefSource = useMemo(
    () => ALL_MODELS.find((m) => m.id === crossRefModelId) ?? ALL_MODELS[0]!,
    [crossRefModelId],
  );
  const crossRefResults = useMemo(
    () => findCrossReferences(crossRefSource, ALL_MODELS, 8),
    [crossRefSource],
  );

  const activeSymptom = useMemo(
    () =>
      DIAGNOSIS_SYMPTOMS.find((s) => s.id === selectedSymptomId) ??
      DIAGNOSIS_SYMPTOMS[0]!,
    [selectedSymptomId],
  );
  const symptomNotes = useMemo(
    () => getNotesForSymptom(notes, activeSymptom.id),
    [notes, activeSymptom.id],
  );

  async function handleShare() {
    const shareData = {
      title: "RegRight — EGS Gas Regulator Reference",
      text: "Gas pressure regulator specs, spring charts, orifice capacities, cross-reference & field diagnosis by Essential Gas Services.",
      url: window.location.href,
    };
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User cancelled or share failed; fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  function openModel(model: RegulatorModel) {
    setSelectedModel(model);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function switchTab(tab: TabId) {
    setSelectedModel(null);
    setActiveTab(tab);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0a1f44] text-white shadow-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => switchTab("browse")}
            className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-left"
          >
            <img
              src="/favicon.svg"
              alt=""
              className="h-9 w-9 shrink-0 rounded-lg border border-white/15 bg-white/5"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-white">
                  RegRight
                </h1>
                <span className="rounded bg-[#e8820c] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  EGS
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Gas Regulator Field Reference
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <InstallButton />
            <button
              type="button"
              onClick={handleShare}
              data-testid="share-btn"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/20"
            >
              {shareCopied ? (
                <Check
                  className="h-4 w-4 text-emerald-300"
                  aria-hidden="true"
                />
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{shareCopied ? "Copied" : "Share"}</span>
            </button>
            <a
              href={EGS_BRAND.phoneTel}
              data-testid="call-egs-btn"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/20"
            >
              <Phone className="h-4 w-4 text-[#e8820c]" aria-hidden="true" />
              <span className="hidden sm:inline">Call EGS</span>
              <span className="sm:hidden">Call</span>
            </a>
          </div>
        </div>

        {/* Navigation tabs */}
        <nav
          aria-label="Main sections"
          className="border-t border-white/10 bg-[#081938]"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-4 gap-1 px-2 py-1.5 sm:px-6">
            {(
              [
                { id: "browse", label: "Browse", icon: Compass },
                { id: "finder", label: "Find a Reg", icon: SlidersHorizontal },
                { id: "crossref", label: "Cross-Ref", icon: ArrowLeftRight },
                { id: "diagnosis", label: "Diagnosis", icon: Stethoscope },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = !selectedModel && activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`tab-${id}`}
                  onClick={() => switchTab(id)}
                  className={`inline-flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1.5 text-xs font-bold transition sm:flex-row sm:gap-2 sm:text-sm ${
                    active
                      ? "bg-[#e8820c] text-white shadow-xs"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Pending offline sync banner */}
      {pendingCount > 0 && (
        <div className="border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-xs font-semibold text-amber-950">
          <CloudOff className="mr-1.5 inline h-3.5 w-3.5" aria-hidden="true" />
          {pendingCount} EGS field {pendingCount === 1 ? "note" : "notes"}{" "}
          queued offline — will sync automatically when signal returns.
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 sm:px-6">
        {selectedModel ? (
          <ModelDetail
            model={selectedModel}
            allNotes={notes}
            onBack={() => setSelectedModel(null)}
            onSelectModel={openModel}
            onNotesChanged={refreshNotes}
          />
        ) : activeTab === "browse" ? (
          <div className="space-y-5" data-testid="browse-view">
            {/* Search & filter bar */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    data-testid="search-input"
                    placeholder="Search model, part #, or spring color (e.g. NGR02, S02A, Green, 325-5)..."
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-10 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0a1f44] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-bold text-[#0a1f44] hover:bg-slate-100"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>{showFilters ? "Hide Filters" : "Filters"}</span>
                </button>
              </div>

              {showFilters && (
                <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label
                      htmlFor="f-gas"
                      className="block text-xs font-bold uppercase text-slate-500"
                    >
                      Gas Type
                    </label>
                    <select
                      id="f-gas"
                      value={gasFilter}
                      onChange={(e) =>
                        setGasFilter(e.target.value as GasType | "ALL")
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
                    >
                      <option value="ALL">All Gases (NG &amp; LP)</option>
                      <option value="NG">Natural Gas (NG)</option>
                      <option value="LP">Propane (LP)</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="f-stage"
                      className="block text-xs font-bold uppercase text-slate-500"
                    >
                      Stage / Role
                    </label>
                    <select
                      id="f-stage"
                      value={stageFilter}
                      onChange={(e) =>
                        setStageFilter(e.target.value as RegulatorStage | "ALL")
                      }
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
                    >
                      <option value="ALL">All Stages</option>
                      {(Object.keys(STAGE_LABELS) as RegulatorStage[]).map(
                        (k) => (
                          <option key={k} value={k}>
                            {STAGE_LABELS[k]}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="f-inlet"
                      className="block text-xs font-bold uppercase text-slate-500"
                    >
                      Inlet Pressure (psig)
                    </label>
                    <input
                      id="f-inlet"
                      type="number"
                      step="any"
                      min="0"
                      value={inletFilter}
                      onChange={(e) => setInletFilter(e.target.value)}
                      placeholder="e.g. 2 or 10"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="f-outlet"
                      className="block text-xs font-bold uppercase text-slate-500"
                    >
                      Needed Outlet (in. w.c.)
                    </label>
                    <input
                      id="f-outlet"
                      type="number"
                      step="any"
                      min="0"
                      value={outletFilter}
                      onChange={(e) => setOutletFilter(e.target.value)}
                      placeholder="e.g. 7 or 11"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base"
                    />
                  </div>
                </div>
              )}

              {/* Brand chips */}
              <div
                className="mt-3 flex flex-wrap gap-1.5"
                role="group"
                aria-label="Filter by brand"
              >
                <button
                  type="button"
                  onClick={() => setBrandId("ALL")}
                  className={`min-h-[40px] cursor-pointer rounded-full px-3.5 text-xs font-bold transition ${
                    brandId === "ALL"
                      ? "bg-[#0a1f44] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  All Brands ({ALL_MODELS.length})
                </button>
                {BRANDS.map((b) => {
                  const count = ALL_MODELS.filter(
                    (m) => m.brandId === b.id,
                  ).length;
                  const active = brandId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      data-testid={`brand-chip-${b.id}`}
                      onClick={() => setBrandId(b.id)}
                      className={`min-h-[40px] cursor-pointer rounded-full px-3.5 text-xs font-bold transition ${
                        active
                          ? "bg-[#e8820c] text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {b.shortName} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Results count */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Showing <strong>{filteredModels.length}</strong> of{" "}
                {ALL_MODELS.length} verified regulator models
              </span>
              {(brandId !== "ALL" ||
                query ||
                gasFilter !== "ALL" ||
                stageFilter !== "ALL" ||
                inletFilter ||
                outletFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setBrandId("ALL");
                    setQuery("");
                    setGasFilter("ALL");
                    setStageFilter("ALL");
                    setInletFilter("");
                    setOutletFilter("");
                  }}
                  className="cursor-pointer font-bold text-[#e8820c] underline"
                >
                  Reset filters
                </button>
              )}
            </div>

            {/* Model cards grid */}
            {filteredModels.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="text-base font-bold text-[#0a1f44]">
                  No regulator models match those filters.
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Try clearing the inlet/outlet filter or searching by a shorter
                  model number.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredModels.map((model) => {
                  const modelNotes = getNotesForModel(notes, model);
                  return (
                    <article
                      key={model.id}
                      data-testid={`model-card-${model.id}`}
                      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-t-4 border-slate-200 border-t-[#0a1f44] bg-white text-left shadow-xs transition hover:border-[#e8820c] hover:shadow-md"
                    >
                      <div className="flex flex-1 flex-col p-4">
                        <button
                          type="button"
                          data-testid={`open-model-${model.id}`}
                          onClick={() => openModel(model)}
                          className="flex flex-1 cursor-pointer flex-col rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8820c]"
                        >
                          <ModelIdentification model={model} />
                          <dl className="mt-3 space-y-1 text-xs text-slate-700">
                            <div>
                              <span className="font-bold text-slate-500">
                                Inlet:{" "}
                              </span>
                              {model.inletPressureLabel}
                            </div>
                            <div>
                              <span className="font-bold text-slate-500">
                                Outlet:{" "}
                              </span>
                              {model.outletPressureLabel}
                            </div>
                            <div>
                              <span className="font-bold text-slate-500">
                                Conn:{" "}
                              </span>
                              {model.connections}
                            </div>
                          </dl>
                          {modelNotes.length > 0 && (
                            <div className="mt-3 inline-flex items-center gap-1.5 self-start rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-950">
                              <Wrench
                                className="h-3 w-3 text-[#e8820c]"
                                aria-hidden="true"
                              />
                              {modelNotes.length} EGS Field{" "}
                              {modelNotes.length === 1 ? "Note" : "Notes"}
                            </div>
                          )}
                          <span className="mt-3 text-sm font-bold text-[#0a1f44] underline underline-offset-2">
                            View specs
                          </span>
                        </button>
                        <ModelPhoto model={model} />
                        <div className="mt-3 flex [&>a]:w-full">
                          <SeePhotos model={model} />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === "finder" ? (
          <div className="space-y-5" data-testid="finder-view">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
              <h2 className="font-display text-xl font-bold text-[#0a1f44]">
                Find a Regulator Helper
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Enter your job&apos;s gas type, inlet pressure, needed outlet
                pressure, and total load to shortlist matching models, springs,
                and orifices.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="finder-gas"
                    className="block text-xs font-bold uppercase text-slate-600"
                  >
                    Gas Type
                  </label>
                  <select
                    id="finder-gas"
                    value={finderGas}
                    onChange={(e) => setFinderGas(e.target.value as GasType)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
                  >
                    <option value="NG">Natural Gas (NG)</option>
                    <option value="LP">Propane (LP)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="finder-inlet"
                    className="block text-xs font-bold uppercase text-slate-600"
                  >
                    Inlet Pressure (psig)
                  </label>
                  <input
                    id="finder-inlet"
                    type="number"
                    step="any"
                    min="0.25"
                    value={finderInlet}
                    onChange={(e) => setFinderInlet(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>

                <div>
                  <label
                    htmlFor="finder-outlet"
                    className="block text-xs font-bold uppercase text-slate-600"
                  >
                    Needed Outlet Pressure
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      id="finder-outlet"
                      type="number"
                      step="any"
                      min="1"
                      value={finderOutlet}
                      onChange={(e) => setFinderOutlet(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base"
                    />
                    <select
                      aria-label="Outlet pressure unit"
                      value={finderOutletUnit}
                      onChange={(e) =>
                        setFinderOutletUnit(e.target.value as "wc" | "psig")
                      }
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 text-base"
                    >
                      <option value="wc">in. w.c.</option>
                      <option value="psig">psig</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="finder-load"
                    className="block text-xs font-bold uppercase text-slate-600"
                  >
                    Total Load
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      id="finder-load"
                      type="number"
                      step="any"
                      min="0"
                      value={finderLoad}
                      onChange={(e) => setFinderLoad(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base"
                    />
                    <select
                      aria-label="Load unit"
                      value={finderLoadUnit}
                      onChange={(e) =>
                        setFinderLoadUnit(e.target.value as "btuhr" | "cfh")
                      }
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 text-base"
                    >
                      <option value="btuhr">BTU/hr</option>
                      <option value="cfh">CFH</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#e8820c]"
                  aria-hidden="true"
                />
                <p>{EGS_BRAND.referenceDisclaimer}</p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-bold text-[#0a1f44]">
                {finderResults.length} candidate{" "}
                {finderResults.length === 1 ? "model" : "models"} found (Norgas
                listed first)
              </p>
              {finderResults.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                  No single model in the database matched that exact
                  inlet/outlet/load combination. Try adjusting the inlet
                  pressure or splitting into a two-stage setup.
                </div>
              ) : (
                finderResults.map((cand) => {
                  const candNotes = getNotesForModel(notes, cand.model);
                  return (
                    <div
                      key={cand.model.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <ModelIdentification
                            model={cand.model}
                            variant="crossref"
                          />
                          <p className="mt-2 text-xs text-slate-600">
                            {cand.headroomNote}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openModel(cand.model)}
                          className="min-h-[44px] cursor-pointer rounded-xl bg-[#0a1f44] px-4 text-sm font-bold text-white hover:bg-[#132f63]"
                        >
                          Open Specs
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                        <div className="rounded-xl bg-slate-50 p-3">
                          <div className="font-bold uppercase text-slate-500">
                            Matching Springs
                          </div>
                          <ul className="mt-1 space-y-1">
                            {cand.matchingSprings.map((s, i) => (
                              <li
                                key={i}
                                className="font-semibold text-slate-800"
                              >
                                {s.color} ({s.range})
                                {s.partNumber ? ` — ${s.partNumber}` : ""}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <div className="font-bold uppercase text-slate-500">
                            Valid Orifices at {finderInlet} psig
                          </div>
                          <p className="mt-1 font-semibold text-slate-800">
                            {cand.validOrifices
                              .map(
                                (o) => `${o.size} (max ${o.maxInletPsig} psi)`,
                              )
                              .join(", ")}
                          </p>
                        </div>
                      </div>

                      <ModelPhoto model={cand.model} />
                      <div className="mt-3 [&>a]:w-full sm:[&>a]:w-auto">
                        <SeePhotos model={cand.model} />
                      </div>

                      {candNotes.length > 0 && (
                        <div className="mt-3">
                          <FieldNotesList
                            notes={candNotes}
                            heading={`EGS Field Notes (${cand.model.brandName})`}
                            onNotesChanged={refreshNotes}
                            compact
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : activeTab === "crossref" ? (
          <div className="space-y-5" data-testid="crossref-view">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
              <h2 className="font-display text-xl font-bold text-[#0a1f44]">
                Brand Cross-Reference
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Pick the regulator on the job to find comparable models from
                other brands by function, gas type, pressure range, and
                capacity.
              </p>

              <div className="mt-4">
                <label
                  htmlFor="crossref-select"
                  className="block text-xs font-bold uppercase text-slate-600"
                >
                  Existing / Reference Model
                </label>
                <select
                  id="crossref-select"
                  value={crossRefModelId}
                  onChange={(e) => setCrossRefModelId(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
                >
                  {BRANDS.map((b) => (
                    <optgroup key={b.id} label={b.name}>
                      {ALL_MODELS.filter((m) => m.brandId === b.id).map((m) => (
                        <option key={m.id} value={m.id}>
                          {b.shortName} — {m.name} ({m.connections})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#e8820c]"
                  aria-hidden="true"
                />
                <p>
                  <strong>Verify before substituting:</strong> Check
                  thread/flange size, face-to-face dimensions, orifice inlet
                  rating, vent size/limiter rules, and internal relief capacity
                  against the manufacturer spec sheet.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {crossRefResults.map(({ model: alt, reasons }) => {
                const altNotes = getNotesForModel(notes, alt);
                return (
                  <div
                    key={alt.id}
                    data-testid={`crossref-card-${alt.id}`}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <ModelIdentification model={alt} variant="crossref" />
                        </div>
                        <button
                          type="button"
                          onClick={() => openModel(alt)}
                          className="min-h-[44px] shrink-0 cursor-pointer rounded-xl bg-[#0a1f44] px-3.5 text-xs font-bold text-white hover:bg-[#132f63]"
                        >
                          View Specs
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-700">
                        {alt.capacitySummary}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Inlet: {alt.inletPressureLabel} • Outlet:{" "}
                        {alt.outletPressureLabel}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {reasons.map((r, i) => (
                          <span
                            key={i}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <ModelPhoto model={alt} />
                      <div className="mt-3 [&>a]:w-full">
                        <SeePhotos model={alt} />
                      </div>
                    </div>

                    {altNotes.length > 0 && (
                      <div className="mt-3">
                        <FieldNotesList
                          notes={altNotes}
                          heading={`EGS Field Notes (${alt.brandName})`}
                          onNotesChanged={refreshNotes}
                          compact
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-5" data-testid="diagnosis-view">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
              <h2 className="font-display text-xl font-bold text-[#0a1f44]">
                Field Diagnosis &amp; Troubleshooting
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Tap the symptom you&apos;re seeing on the manometer or at the
                regulator for likely causes, step-by-step field checks, and
                shared EGS Field Notes.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {DIAGNOSIS_SYMPTOMS.map((sym) => {
                  const active = sym.id === activeSymptom.id;
                  const noteCount = getNotesForSymptom(notes, sym.id).length;
                  return (
                    <button
                      key={sym.id}
                      type="button"
                      data-testid={`symptom-btn-${sym.id}`}
                      onClick={() => setSelectedSymptomId(sym.id)}
                      className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                        active
                          ? "bg-[#0a1f44] text-white shadow-xs"
                          : "border border-slate-200 bg-slate-50 text-slate-800 hover:border-[#e8820c]"
                      }`}
                    >
                      <span>{sym.shortTitle}</span>
                      {noteCount > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            active
                              ? "bg-[#e8820c] text-white"
                              : "bg-amber-200 text-amber-950"
                          }`}
                        >
                          {noteCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active symptom guide */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="rounded-md bg-orange-100 px-2.5 py-1 text-xs font-bold text-[#9a4e00]">
                {activeSymptom.category}
              </span>
              <h3 className="mt-2 font-display text-2xl font-bold text-[#0a1f44]">
                {activeSymptom.title}
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                {activeSymptom.summary}
              </p>

              {activeSymptom.safetyNote && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-900">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                    aria-hidden="true"
                  />
                  <p>{activeSymptom.safetyNote}</p>
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Likely Causes
                  </h4>
                  <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-slate-800">
                    {activeSymptom.likelyCauses.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Field Checks
                  </h4>
                  <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-800">
                    {activeSymptom.fieldChecks.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>

            {/* Matching EGS Field Notes for this symptom */}
            <FieldNotesList
              notes={symptomNotes}
              heading={`EGS Field Notes for "${activeSymptom.shortTitle}"`}
              emptyText="No EGS field notes logged for this symptom yet. Open any regulator model and tap 'Add Field Note' to share what worked."
              onNotesChanged={refreshNotes}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-slate-200 bg-[#0a1f44] text-slate-200">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-6 text-xs sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-sm font-bold text-white">
                {EGS_BRAND.companyName} — {EGS_BRAND.location}
              </p>
              <p className="mt-0.5 text-slate-300">
                {EGS_BRAND.appName} v{EGS_BRAND.version} • Gas Pressure
                Regulator Field Reference
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-semibold">
              <a
                href={EGS_BRAND.phoneTel}
                className="text-[#f5a03c] underline-offset-2 hover:underline"
              >
                {EGS_BRAND.phoneDisplay}
              </a>
              <a
                href={EGS_BRAND.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white underline-offset-2 hover:underline"
              >
                essentialgasservices.com
              </a>
            </div>
          </div>
          <p className="border-t border-white/10 pt-3 text-[11px] leading-relaxed text-slate-300">
            {EGS_BRAND.ncCodeNote}
          </p>
        </div>
      </footer>
    </div>
  );
}
