"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type CopyStatus = "idle" | "copied" | "manual";

function copyWithSelection(text: string) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.appendChild(textarea);
  textarea.focus({ preventScroll: true });
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  const writeCopyData = (event: ClipboardEvent) => {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/plain", text);
    event.preventDefault();
  };

  document.addEventListener("copy", writeCopyData, { once: true });
  const copied = document.execCommand("copy");
  document.removeEventListener("copy", writeCopyData);
  textarea.remove();
  return copied;
}

async function writeSummaryToClipboard(summary: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(summary);
      return true;
    } catch {
      // Fall through for browsers that expose the API but deny clipboard access.
    }
  }

  try {
    return copyWithSelection(summary);
  } catch {
    return false;
  }
}

export function ExportSummaryButton({ summary }: { summary: string }) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const [manualCopyOpen, setManualCopyOpen] = useState(false);
  const resetTimer = useRef<number | null>(null);
  const manualText = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => {
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
  }, []);

  useEffect(() => {
    if (!manualCopyOpen) return;
    window.requestAnimationFrame(() => {
      manualText.current?.focus();
      manualText.current?.select();
    });
  }, [manualCopyOpen]);

  const copy = async () => {
    const copied = await writeSummaryToClipboard(summary);
    setStatus(copied ? "copied" : "manual");
    setManualCopyOpen(!copied);

    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    if (copied) resetTimer.current = window.setTimeout(() => setStatus("idle"), 1_800);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={copy}
        aria-live="polite"
        className={status === "manual" ? "border-warning/40 text-warning" : undefined}
      >
        {status === "copied" ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
        {status === "copied" ? "Copied" : status === "manual" ? "Copy manually" : "Copy summary"}
      </Button>

      {manualCopyOpen ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-copy-title"
          onKeyDown={(event) => {
            if (event.key === "Escape") setManualCopyOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-xl border border-line bg-surface p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="manual-copy-title" className="text-sm font-semibold text-white">Copy summary</h2>
                <p className="mt-1 text-xs text-muted">Clipboard access is blocked here. The summary is selected—press Cmd/Ctrl+C to copy it.</p>
              </div>
              <button
                type="button"
                aria-label="Close manual copy"
                onClick={() => {
                  setManualCopyOpen(false);
                  setStatus("idle");
                }}
                className="rounded-md p-1 text-muted hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              ref={manualText}
              readOnly
              value={summary}
              aria-label="Summary text"
              onFocus={(event) => event.currentTarget.select()}
              className="mt-4 h-64 w-full resize-none rounded-lg border border-line bg-black/25 p-3 font-mono text-xs leading-relaxed text-ink outline-none focus:border-warning/50"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
