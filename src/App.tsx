import { useState, useEffect, useCallback } from 'react';
import { Moon, Sun } from 'lucide-react';
import { AngleUnit, CalculatorMode, HistoryEntry } from './types';
import { CalculatorPad } from './components/CalculatorPad';
import { HistoryTape } from './components/HistoryTape';
import { UnitConverter } from './components/UnitConverter';
import { FinanceCalculator } from './components/FinanceCalculator';

const STORAGE_KEYS = {
  history: 'abacus_history_v1',
  memory: 'abacus_memory_v1',
  angleUnit: 'abacus_angle_v1',
  theme: 'abacus_theme_v1',
};

const NAV_ITEMS: Array<{ id: CalculatorMode; label: string }> = [
  { id: 'standard', label: 'Standard' },
  { id: 'scientific', label: 'Scientific' },
  { id: 'converter', label: 'Unit Converter' },
  { id: 'finance', label: 'Finance' },
];

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 100) : [];
  } catch {
    return [];
  }
}

function loadMemory(): number | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.memory);
    if (raw === null) return null;
    const num = Number(raw);
    return Number.isFinite(num) ? num : null;
  } catch {
    return null;
  }
}

function loadAngleUnit(): AngleUnit {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.angleUnit);
    return raw === 'RAD' ? 'RAD' : 'DEG';
  } catch {
    return 'DEG';
  }
}

function loadTheme(): 'light' | 'dark' {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.theme);
    if (raw === 'dark' || raw === 'light') return raw;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export default function App() {
  const [mode, setMode] = useState<CalculatorMode>('standard');
  const [angleUnit, setAngleUnit] = useState<AngleUnit>(loadAngleUnit);
  const [memory, setMemory] = useState<number | null>(loadMemory);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [theme, setTheme] = useState<'light' | 'dark'>(loadTheme);
  const [recalledValue, setRecalledValue] = useState<{ text: string; seq: number } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  useEffect(() => {
    try {
      if (memory === null) {
        localStorage.removeItem(STORAGE_KEYS.memory);
      } else {
        localStorage.setItem(STORAGE_KEYS.memory, String(memory));
      }
    } catch {
      // Ignore storage errors
    }
  }, [memory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.angleUnit, angleUnit);
    } catch {
      // Ignore storage errors
    }
  }, [angleUnit]);

  const handleRecordHistory = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => [entry, ...prev].slice(0, 100));
  }, []);

  const handleDeleteHistory = useCallback((id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const handleUpdateNote = useCallback((id: string, note: string) => {
    setHistory((prev) => prev.map((item) => (item.id === id ? { ...item, note } : item)));
  }, []);

  const handleRecall = useCallback((text: string) => {
    setRecalledValue((prev) => ({ text, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const showTape = mode === 'standard' || mode === 'scientific';

  const modeHeading: Record<CalculatorMode, string> = {
    standard: 'Standard Calculator',
    scientific: 'Scientific Calculator',
    converter: 'Unit Converter',
    finance: 'Financial Calculators',
  };

  const modeDescription: Record<CalculatorMode, string> = {
    standard: 'Everyday arithmetic with live preview, memory registers, and a running tape.',
    scientific: 'Trigonometric, logarithmic, exponential, and factorial evaluation.',
    converter: 'Instant two-way conversion across length, mass, temperature, volume, data, and speed.',
    finance: 'Loan amortization, compound interest projections, and bill splitting.',
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F3F5] text-[#14171A] dark:bg-[#0E1114] dark:text-[#F1F5F9] transition-colors duration-200">
      {/* Three-zone top navigation bar */}
      <header className="border-b border-[#E2E5EA] dark:border-[#22272F] bg-white/90 dark:bg-[#13171B]/90 backdrop-blur-sm">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setMode('standard')}
            className="text-lg font-bold tracking-tight text-[#14171A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E1F] rounded"
          >
            Abacus
          </button>

          <nav className="hidden md:flex items-center gap-7" aria-label="Calculator modes">
            {NAV_ITEMS.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E1F] rounded ${
                    active
                      ? 'text-[#14171A] dark:text-white'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[18px] h-[2px] bg-[#D94E1F] dark:bg-[#E35627]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-[#334155] dark:text-[#CBD5E1] bg-[#F2F3F5] dark:bg-[#1E232A] hover:bg-[#E6E9EE] dark:hover:bg-[#272D36] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E1F]"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </>
            )}
          </button>
        </div>

        {/* Mobile mode navigation strip */}
        <nav
          className="md:hidden flex items-center gap-1 px-4 pb-3 overflow-x-auto tape-scroll"
          aria-label="Calculator modes"
        >
          {NAV_ITEMS.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#14171A] text-white dark:bg-[#F1F5F9] dark:text-[#0E1114]'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main workspace */}
      <main className="flex-1 w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-[#14171A] dark:text-[#F8FAFC]">
            {modeHeading[mode]}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-xl">
            {modeDescription[mode]}
          </p>
        </div>

        {showTape ? (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-stretch">
            <CalculatorPad
              mode={mode}
              angleUnit={angleUnit}
              onAngleUnitChange={setAngleUnit}
              memory={memory}
              onMemoryChange={setMemory}
              onRecordHistory={handleRecordHistory}
              recalledValue={recalledValue}
              history={history}
            />
            <HistoryTape
              entries={history}
              onRecall={handleRecall}
              onDelete={handleDeleteHistory}
              onClearAll={handleClearHistory}
              onUpdateNote={handleUpdateNote}
            />
          </div>
        ) : mode === 'converter' ? (
          <UnitConverter />
        ) : (
          <FinanceCalculator />
        )}
      </main>

      <footer className="border-t border-[#E2E5EA] dark:border-[#1E232A] mt-auto">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B] dark:text-[#8692A3]">
          <span>Abacus</span>
          <span>Calculations run privately in your browser and history stays on this device.</span>
        </div>
      </footer>
    </div>
  );
}
