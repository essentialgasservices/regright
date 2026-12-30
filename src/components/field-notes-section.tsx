import { useState } from "react";
import { CloudOff, MessageSquarePlus, Trash2, Wrench, X } from "lucide-react";
import { DIAGNOSIS_SYMPTOMS, type FieldNote, type RegulatorModel } from "../data";
import { deleteFieldNote, submitFieldNote } from "../lib/notes-client";

interface FieldNotesListProps {
  notes: FieldNote[];
  heading?: string;
  emptyText?: string;
  onNotesChanged: () => void;
  compact?: boolean;
}

export function FieldNotesList({
  notes,
  heading = "EGS Field Notes",
  emptyText = "No EGS field notes logged yet.",
  onNotesChanged,
  compact = false,
}: FieldNotesListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletePasscode, setDeletePasscode] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete(noteId: string) {
    setBusy(true);
    setDeleteError(null);
    const res = await deleteFieldNote(noteId, deletePasscode);
    setBusy(false);
    if (!res.ok) {
      setDeleteError(res.error || "Could not remove note.");
      return;
    }
    setDeletingId(null);
    setDeletePasscode("");
    onNotesChanged();
  }

  return (
    <section
      data-testid="egs-field-notes-section"
      className={`rounded-2xl border-2 border-amber-300 bg-amber-50/70 ${compact ? "p-3.5" : "p-4 sm:p-5"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#e8820c] text-white">
            <Wrench className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-base font-bold text-[#0a1f44]">{heading}</h3>
            <p className="text-xs text-amber-900/80">
              Real-world EGS tech experience — separate from manufacturer specs.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-xs font-bold text-amber-950">
          {notes.length} {notes.length === 1 ? "note" : "notes"}
        </span>
      </div>

      {notes.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">{emptyText}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {notes.map((note) => {
            const dateStr = new Date(note.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
            return (
              <li
                key={note.id}
                data-testid="field-note-card"
                className="rounded-xl border border-amber-200 bg-white p-3.5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[#0a1f44] px-2 py-0.5 text-xs font-bold text-white">
                      {note.symptomLabel}
                    </span>
                    {note.modelName && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {note.modelName}
                      </span>
                    )}
                    {note.pendingSync && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        <CloudOff className="h-3 w-3" aria-hidden="true" />
                        Queued offline
                      </span>
                    )}
                  </div>
                  {!note.isSeed && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeletingId(deletingId === note.id ? null : note.id);
                        setDeleteError(null);
                      }}
                      aria-label="Hide or delete field note"
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>

                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                  {note.finding}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">{note.author}</span>
                  <span>•</span>
                  <span>{dateStr}</span>
                </div>

                {deletingId === note.id && (
                  <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
                    <p className="text-xs font-semibold text-red-900">
                      Enter EGS team passcode to hide/delete this note:
                    </p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="password"
                        value={deletePasscode}
                        onChange={(e) => setDeletePasscode(e.target.value)}
                        placeholder="EGS team passcode"
                        className="min-h-[44px] flex-1 rounded-lg border border-red-300 bg-white px-3 text-base text-slate-900"
                      />
                      <button
                        type="button"
                        disabled={busy || (!note.pendingSync && !deletePasscode.trim())}
                        onClick={() => confirmDelete(note.id)}
                        className="min-h-[44px] cursor-pointer rounded-lg bg-red-700 px-4 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50"
                      >
                        {busy ? "Removing..." : "Confirm Remove"}
                      </button>
                    </div>
                    {deleteError && <p className="mt-1.5 text-xs font-semibold text-red-700">{deleteError}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

interface AddFieldNoteModalProps {
  model: RegulatorModel;
  onClose: () => void;
  onSaved: () => void;
}

export function AddFieldNoteModal({ model, onClose, onSaved }: AddFieldNoteModalProps) {
  const [symptomId, setSymptomId] = useState<string>(DIAGNOSIS_SYMPTOMS[0]!.id);
  const [otherSymptom, setOtherSymptom] = useState("");
  const [finding, setFinding] = useState("");
  const [author, setAuthor] = useState("");
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const todayDisplay = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const chosenSymptom = DIAGNOSIS_SYMPTOMS.find((s) => s.id === symptomId);
    const symptomLabel =
      symptomId === "other" ? otherSymptom.trim() : (chosenSymptom?.title ?? "Other");

    if (symptomLabel.length < 2) {
      setError("Please pick a symptom or type one under Other.");
      return;
    }
    if (finding.trim().length < 5) {
      setError("Please enter what you found or what fixed it (at least 5 characters).");
      return;
    }
    if (!passcode.trim()) {
      setError("Enter the EGS team passcode to post a shared note.");
      return;
    }

    setSubmitting(true);
    const result = await submitFieldNote({
      brandId: model.brandId,
      modelId: model.id,
      modelName: `${model.brandName} ${model.name}`,
      symptomId,
      symptomLabel,
      finding: finding.trim(),
      author: author.trim(),
      passcode: passcode.trim(),
    });
    setSubmitting(false);

    if (result.status === "error") {
      setError(result.error || "Could not save field note.");
      return;
    }

    if (result.status === "queued") {
      setStatusMsg("No signal — saved on your phone and will sync automatically when back online.");
      onSaved();
      setTimeout(onClose, 1400);
      return;
    }

    onSaved();
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-note-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="add-note-title" className="font-display text-lg font-bold text-[#0a1f44]">
              Add EGS Field Note
            </h2>
            <p className="text-xs text-slate-600">
              {model.brandName} — <strong>{model.name}</strong> • {todayDisplay}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add field note form"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" data-testid="add-field-note-form">
          <div>
            <label htmlFor="note-symptom" className="block text-sm font-bold text-slate-800">
              Symptom
            </label>
            <select
              id="note-symptom"
              value={symptomId}
              onChange={(e) => setSymptomId(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
            >
              {DIAGNOSIS_SYMPTOMS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
              <option value="other">Other (type below)</option>
            </select>
          </div>

          {symptomId === "other" && (
            <div>
              <label htmlFor="note-other-symptom" className="block text-sm font-bold text-slate-800">
                Describe symptom
              </label>
              <input
                id="note-other-symptom"
                type="text"
                maxLength={120}
                value={otherSymptom}
                onChange={(e) => setOtherSymptom(e.target.value)}
                placeholder="e.g. Diaphragm buzzing at low fire"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>
          )}

          <div>
            <label htmlFor="note-finding" className="block text-sm font-bold text-slate-800">
              What you found / what fixed it
            </label>
            <textarea
              id="note-finding"
              rows={3}
              maxLength={1200}
              value={finding}
              onChange={(e) => setFinding(e.target.value)}
              placeholder="Short, plain field tip for the next EGS tech..."
              className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-base text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="note-author" className="block text-sm font-bold text-slate-800">
                Your name or initials <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <input
                id="note-author"
                type="text"
                maxLength={60}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Chris or CS"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="note-passcode" className="block text-sm font-bold text-slate-800">
                EGS team passcode
              </label>
              <input
                id="note-passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Required to post"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}
          {statusMsg && (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
              {statusMsg}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] cursor-pointer rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              data-testid="submit-field-note-btn"
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#e8820c] px-5 text-sm font-bold text-white hover:bg-[#d17208] disabled:opacity-60"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Saving..." : "Save Field Note"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
