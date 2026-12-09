import { useState } from 'react';
import {
  ChevronDown,
  ClipboardPaste,
  Copy,
  ExternalLink,
  FileDown,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { AiProvider, AppSettings, SendMethod } from '../data/types';

interface AiDispatchBarProps {
  settings: AppSettings;
  primaryLabel: string;
  isGenerating: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onGenerateAuto: () => void;
  onSendToExternalAi: (provider: AiProvider, method: SendMethod) => void;
  onCopyPrompt: () => void;
  onOpenPasteModal: () => void;
}

const PROVIDERS: { id: AiProvider; name: string; tag: string }[] = [
  { id: 'claude', name: 'Claude', tag: 'Disarankan' },
  { id: 'chatgpt', name: 'ChatGPT', tag: 'Populer' },
  { id: 'gemini', name: 'Gemini', tag: 'Google AI' },
];

export function AiDispatchBar({
  settings,
  primaryLabel,
  isGenerating,
  onUpdateSettings,
  onGenerateAuto,
  onSendToExternalAi,
  onCopyPrompt,
  onOpenPasteModal,
}: AiDispatchBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const currentProvider = PROVIDERS.find((p) => p.id === settings.aiProvider) || PROVIDERS[0];

  return (
    <div className="shrink-0 bg-white border-t border-blue-100 p-3 space-y-2 shadow-[0_-4px_12px_rgba(15,23,42,0.04)] relative">
      {/* 1-Click Direct Auto Generation (Gemini API or Smart Local Demo) */}
      <button
        type="button"
        disabled={isGenerating}
        onClick={onGenerateAuto}
        className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-700 to-sky-600 hover:from-blue-800 hover:to-sky-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm shadow-blue-700/25 transition-all"
      >
        {isGenerating ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Sparkles className="w-4 h-4" />
        )}
        <span>{isGenerating ? 'Sedang menyusun...' : primaryLabel}</span>
      </button>

      {/* BYO-AI Split Button (Zero API Cost Workflow) */}
      <div className="flex items-stretch gap-1.5">
        <button
          type="button"
          onClick={() => onSendToExternalAi(settings.aiProvider, settings.sendMethod)}
          className="flex-1 py-2 px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          {settings.sendMethod === 'md' ? (
            <FileDown className="w-3.5 h-3.5" />
          ) : (
            <ExternalLink className="w-3.5 h-3.5" />
          )}
          <span>Kirim ke {currentProvider.name}</span>
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          title="Pilih AI tujuan & metode kirim prompt"
          className="px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center transition-colors"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Dropdown Popover for AI Provider & Send Method */}
      {menuOpen && (
        <div className="absolute bottom-full left-3 right-3 mb-2 bg-white border border-blue-200 rounded-xl shadow-xl p-3 space-y-3 z-30">
          <div>
            <div className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase mb-1.5">
              Kirim ke AI mana?
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onUpdateSettings({ aiProvider: p.id })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition-colors ${
                    settings.aiProvider === p.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase mb-1.5">
              Metode kirim prompt
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'direct', label: 'Prompt' },
                  { id: 'link', label: 'Sisip link' },
                  { id: 'md', label: 'File .md' },
                ] as { id: SendMethod; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ sendMethod: m.id });
                    setMenuOpen(false);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    settings.sendMethod === m.id
                      ? 'bg-sky-50 text-sky-800 border-sky-400'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-2 text-xs text-slate-600 pt-1 border-t border-slate-100 cursor-pointer">
            <span>Minta jawaban sebagai file .txt</span>
            <input
              type="checkbox"
              checked={settings.replyAsTxt}
              onChange={(e) => onUpdateSettings({ replyAsTxt: e.target.checked })}
              className="rounded border-slate-300 text-blue-600"
            />
          </label>
        </div>
      )}

      {/* Quick Secondary Row: Salin Prompt + Tempel Jawaban */}
      <div className="flex items-center justify-between pt-0.5 text-[11px] font-semibold">
        <button
          type="button"
          onClick={onCopyPrompt}
          className="inline-flex items-center gap-1 text-slate-600 hover:text-blue-700 transition-colors"
        >
          <Copy className="w-3 h-3" />
          Salin prompt
        </button>
        <button
          type="button"
          onClick={onOpenPasteModal}
          className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 transition-colors"
        >
          <ClipboardPaste className="w-3 h-3" />
          Tempel jawaban
        </button>
      </div>
    </div>
  );
}
