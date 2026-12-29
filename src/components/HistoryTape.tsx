import { useState } from 'react';
import { Trash2, Download, Copy, Check, X } from 'lucide-react';
import { HistoryEntry } from '../types';

interface HistoryTapeProps {
  entries: HistoryEntry[];
  onRecall: (text: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onUpdateNote: (id: string, note: string) => void;
}

function formatTime(ts: number): string {
  const date = new Date(ts);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function HistoryTape({
  entries,
  onRecall,
  onDelete,
  onClearAll,
  onUpdateNote,
}: HistoryTapeProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const handleCopy = async (entry: HistoryEntry) => {
    try {
      await navigator.clipboard.writeText(entry.result.replace(/,/g, ''));
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleExport = () => {
    if (entries.length === 0) return;
    const lines = entries
      .slice()
      .reverse()
      .map((entry) => {
        const label = entry.note ? `  // ${entry.note}` : '';
        return `${entry.expression} = ${entry.result}${label}`;
      });
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `abacus-tape-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const startEditing = (entry: HistoryEntry) => {
    setEditingId(entry.id);
    setDraftNote(entry.note ?? '');
  };

  const commitNote = (id: string) => {
    onUpdateNote(id, draftNote.trim());
    setEditingId(null);
  };

  return (
    <aside className="bg-white dark:bg-[#161A1F] border border-[#E2E5EA] dark:border-[#262C34] rounded-2xl p-5 flex flex-col h-full min-h-[420px] lg:max-h-[680px]">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#ECEEF2] dark:border-[#232830]">
        <div>
          <h2 className="text-sm font-semibold text-[#14171A] dark:text-[#F1F5F9]">
            Calculation Tape
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
            {entries.length === 0
              ? 'No entries yet'
              : `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} saved locally`}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            disabled={entries.length === 0}
            className="p-2 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#21262E] transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            title="Export tape as text file"
            aria-label="Export calculation tape"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClearAll}
            disabled={entries.length === 0}
            className="p-2 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2C1A1D] transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            title="Clear all history"
            aria-label="Clear calculation tape"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
          <p className="text-sm font-medium text-[#334155] dark:text-[#CBD5E1]">
            Your paper tape is empty
          </p>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1.5 max-w-[240px] leading-relaxed">
            Evaluate an expression to keep a running log. Click any past line to reuse it or add a short note.
          </p>
        </div>
      ) : (
        <ul className="flex-1 overflow-y-auto tape-scroll divide-y divide-[#F1F3F6] dark:divide-[#20262E] -mx-2 px-2 mt-2">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="group py-3.5 px-2 rounded-lg hover:bg-[#F7F8FA] dark:hover:bg-[#1B2027] transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5 tabular-nums">
                  <span>{formatTime(entry.timestamp)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{entry.mode}</span>
                </div>

                <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => handleCopy(entry)}
                    className="p-1 rounded text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white cursor-pointer"
                    aria-label="Copy result"
                    title="Copy result"
                  >
                    {copiedId === entry.id ? (
                      <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry.id)}
                    className="p-1 rounded text-[#64748B] dark:text-[#94A3B8] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] cursor-pointer"
                    aria-label="Delete entry"
                    title="Delete entry"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onRecall(entry.expression)}
                className="w-full text-right mt-1 text-xs font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white transition-colors truncate cursor-pointer block"
                title="Click to recall expression"
              >
                {entry.expression} =
              </button>

              <button
                type="button"
                onClick={() => onRecall(entry.result.replace(/,/g, ''))}
                className="w-full text-right mt-0.5 text-lg font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F8FAFC] hover:text-[#D94E1F] dark:hover:text-[#F07144] transition-colors truncate cursor-pointer block"
                title="Click to insert result"
              >
                {entry.result}
              </button>

              <div className="mt-1.5 flex justify-end">
                {editingId === entry.id ? (
                  <form
                    className="w-full flex items-center gap-1.5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitNote(entry.id);
                    }}
                  >
                    <input
                      type="text"
                      value={draftNote}
                      onChange={(e) => setDraftNote(e.target.value)}
                      onBlur={() => commitNote(entry.id)}
                      placeholder="Add label (e.g. Q4 subtotal)"
                      autoFocus
                      className="w-full text-xs bg-white dark:bg-[#0F1216] border border-[#D1D5DB] dark:border-[#343C46] rounded-md px-2 py-1 text-[#14171A] dark:text-[#F1F5F9] focus:outline-none focus:ring-1 focus:ring-[#D94E1F]"
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => startEditing(entry)}
                    className="text-[11px] text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white transition-colors cursor-pointer truncate max-w-full"
                  >
                    {entry.note ? entry.note : 'Add note'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
