import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, ExternalLink, X } from "lucide-react";
import type { RegulatorModel } from "../data";
import { STAGE_LABELS } from "../lib/regulators";

export function ModelBadges({ model }: { model: RegulatorModel }) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {model.gasTypes.map((g) => (
        <span
          key={g}
          className="rounded-md bg-orange-100 px-2 py-0.5 text-xs font-bold text-[#9a4e00]"
        >
          {g}
        </span>
      ))}
      {model.stages.map((s) => (
        <span
          key={s}
          className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-[#0a1f44]"
        >
          {STAGE_LABELS[s]}
        </span>
      ))}
      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
        {model.designType}
      </span>
    </div>
  );
}

export function ModelIdentification({
  model,
  variant = "card",
}: {
  model: RegulatorModel;
  variant?: "card" | "crossref" | "detail";
}) {
  const detail = variant === "detail";
  const Heading = detail ? "h2" : variant === "crossref" ? "h3" : "h2";
  const parts = detail ? model.partNumbers : model.partNumbers.slice(0, 6);
  const remaining = model.partNumbers.length - parts.length;
  return (
    <div className="min-w-0 break-words">
      <p
        className={
          detail
            ? "text-sm font-bold uppercase tracking-wide text-[#9a4e00] sm:text-base"
            : "text-xs font-bold uppercase tracking-wide text-[#9a4e00]"
        }
      >
        {model.brandName}
      </p>
      <Heading
        className={
          detail
            ? "mt-1 font-display text-3xl font-bold leading-tight text-[#0a1f44] sm:text-4xl"
            : "mt-0.5 font-display text-xl font-bold leading-tight text-[#0a1f44]"
        }
      >
        {model.name}
      </Heading>
      {parts.length > 0 && (
        <div className="mt-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Part numbers
          </p>
          <div className="mt-1 flex flex-wrap gap-1">
            {parts.map((p, i) => (
              <span
                key={p + "-" + i}
                className={
                  "max-w-full break-all rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono font-semibold text-[#0a1f44] " +
                  (detail ? "text-sm" : "text-xs")
                }
              >
                {p}
              </span>
            ))}
            {remaining > 0 && (
              <span className="self-center px-1 text-xs font-semibold text-slate-600">
                +{remaining} more
              </span>
            )}
          </div>
        </div>
      )}
      <ModelBadges model={model} />
    </div>
  );
}

export function SeePhotos({ model }: { model: RegulatorModel }) {
  return (
    <a
      href={model.catalogUrl}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={"see-photos-" + model.id}
      aria-label={
        "See photos of " +
        model.brandName +
        " " +
        model.name +
        " (opens in a new tab)"
      }
      title={model.catalogLabel}
      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#e8820c] px-4 py-2.5 text-base font-bold text-[#0a1f44] shadow-sm transition hover:bg-[#f09425] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a1f44] sm:w-auto"
    >
      <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>See photos</span>
      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
    </a>
  );
}

export function ModelPhoto({
  model,
  detail = false,
  className = "mt-3",
}: {
  model: RegulatorModel;
  detail?: boolean;
  className?: string;
}) {
  const photos = model.photos ?? [];
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isOpen = openIndex !== null;

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    const trigger = triggerRef.current;
    dialog?.showModal();
    return () => {
      if (dialog?.open) dialog.close();
      trigger?.focus();
    };
  }, [isOpen]);

  const first = photos[0];
  if (!first) return null;
  const selected = openIndex !== null ? photos[openIndex] : undefined;

  return (
    <figure className={className} data-testid={"model-photo-" + model.id}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpenIndex(0)}
        aria-label={"Enlarge photo: " + first.alt}
        className="flex min-h-[44px] w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-xl bg-slate-50"
      >
        <img
          src={first.src}
          alt={first.alt}
          loading="lazy"
          decoding="async"
          className={
            "w-full object-contain " + (detail ? "h-64 sm:h-80" : "h-40")
          }
        />
      </button>
      {first.caption && (
        <figcaption className="mt-1 text-xs text-slate-600">
          {first.caption}
        </figcaption>
      )}
      {selected &&
        createPortal(
          <dialog
            ref={dialogRef}
            aria-label={selected.alt}
            data-testid="photo-lightbox"
            onCancel={(e) => {
              e.preventDefault();
              setOpenIndex(null);
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpenIndex(null);
            }}
            className="m-auto max-h-[96dvh] w-[calc(100%-1rem)] max-w-5xl overflow-auto rounded-2xl bg-[#0a1f44] p-3 text-white backdrop:bg-black/80"
          >
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="min-w-0 break-words text-sm font-bold">
                {model.brandName} {model.name}
                {photos.length > 1 &&
                  " (" + ((openIndex ?? 0) + 1) + " / " + photos.length + ")"}
              </p>
              <button
                type="button"
                autoFocus
                onClick={() => setOpenIndex(null)}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-white px-3 text-sm font-bold text-[#0a1f44]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Close
              </button>
            </div>
            <img
              src={selected.src}
              alt={selected.alt}
              decoding="async"
              className="mx-auto max-h-[72dvh] w-full object-contain"
            />
            {selected.caption && (
              <p className="mt-2 text-center text-sm">{selected.caption}</p>
            )}
            {photos.length > 1 && (
              <div className="mt-3 flex justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setOpenIndex(
                      ((openIndex ?? 0) - 1 + photos.length) % photos.length,
                    )
                  }
                  className="min-h-[44px] cursor-pointer rounded-xl bg-white px-4 text-sm font-bold text-[#0a1f44]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setOpenIndex(((openIndex ?? 0) + 1) % photos.length)
                  }
                  className="min-h-[44px] cursor-pointer rounded-xl bg-white px-4 text-sm font-bold text-[#0a1f44]"
                >
                  Next
                </button>
              </div>
            )}
          </dialog>,
          document.body,
        )}
    </figure>
  );
}
