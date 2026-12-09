import { useEffect, useRef, useState } from 'react';
import { ClipboardPaste, Copy, FileDown, X } from 'lucide-react';
import type { AiPromptPackage } from '../engine/aiService';

interface AiPasteModalProps {
  open: boolean;
  promptPkg: AiPromptPackage | null;
  onApplyResponse: (rawText: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function AiPasteModal({
  open,
  promptPkg,
  onApplyResponse,
  onClose,
  onNotify,
}: AiPasteModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [rawInput, setRawInput] = useState('');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      setRawInput('');
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const handleDownloadMd = () => {
    if (!promptPkg) return;
    const blob = new Blob([promptPkg.promptText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prompt-${promptPkg.targetStep}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ai-paste-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="studio-dialog w-[92vw] max-w-2xl overflow-hidden"
    >
      {open && (
        <div className="bg-white flex flex-col">
          <div className="px-5 py-4 border-b border-blue-100 flex items-center justify-between">
            <div>
              <h1 id="ai-paste-title" className="text-base font-extrabold text-slate-900">
                Tempel Jawaban AI (Tanpa Biaya API)
              </h1>
              <p className="text-xs text-slate-500">
                Tempel hasil JSON atau teks naskah dari Claude, ChatGPT, atau Gemini untuk langsung diterapkan ke proyek.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dialog"
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto studio-scroll">
            {promptPkg && (
              <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-blue-900">{promptPkg.title}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(promptPkg.promptText);
                        onNotify('Prompt disalin ke clipboard!');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-[11px] font-bold text-blue-800 inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Salin prompt
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadMd}
                      className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-[11px] font-bold text-blue-800 inline-flex items-center gap-1"
                    >
                      <FileDown className="w-3 h-3" /> Unduh .md
                    </button>
                  </div>
                </div>
                <pre className="text-[11px] font-mono-code text-slate-700 bg-white border border-blue-100 rounded-lg p-2.5 max-h-28 overflow-y-auto whitespace-pre-wrap">
                  {promptPkg.promptText}
                </pre>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  Jawaban dari AI (JSON atau teks per baris)
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const t = await navigator.clipboard.readText();
                      if (t) setRawInput(t);
                    } catch {
                      onNotify('Tekan Ctrl+V langsung pada kotak teks di bawah.');
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
                >
                  <ClipboardPaste className="w-3 h-3" /> Tempel dari clipboard
                </button>
              </div>
              <textarea
                rows={7}
                autoFocus
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="Tempel respons JSON dari Claude / ChatGPT / Gemini di sini..."
                className="w-full p-3 text-xs font-mono-code bg-slate-50 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none"
              />
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!rawInput.trim()}
              onClick={() => onApplyResponse(rawInput)}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold"
            >
              Terapkan ke Proyek
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
