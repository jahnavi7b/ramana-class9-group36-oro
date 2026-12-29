import { useState, useEffect, useCallback } from 'react';
import { Delete, Copy, Check, AlertCircle } from 'lucide-react';
import { AngleUnit, HistoryEntry } from '../types';
import {
  evaluateExpression,
  formatNumber,
  prettyFormatInput,
  tryEvaluatePreview,
} from '../lib/mathEngine';

interface CalculatorPadProps {
  mode: 'standard' | 'scientific';
  angleUnit: AngleUnit;
  onAngleUnitChange: (unit: AngleUnit) => void;
  memory: number | null;
  onMemoryChange: (value: number | null) => void;
  onRecordHistory: (entry: HistoryEntry) => void;
  recalledValue: { text: string; seq: number } | null;
  history: HistoryEntry[];
}

export function CalculatorPad({
  mode,
  angleUnit,
  onAngleUnitChange,
  memory,
  onMemoryChange,
  onRecordHistory,
  recalledValue,
  history,
}: CalculatorPadProps) {
  const [expression, setExpression] = useState('');
  const [lastExpression, setLastExpression] = useState('');
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSecond, setIsSecond] = useState(false);
  const [copied, setCopied] = useState(false);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);

  const isScientific = mode === 'scientific';

  // Apply recalled expression or result from the tape
  useEffect(() => {
    if (!recalledValue) return;
    setExpression(recalledValue.text);
    setLastExpression('');
    setJustEvaluated(false);
    setErrorMsg(null);
    setHistoryCursor(-1);
  }, [recalledValue]);

  const clearAll = useCallback(() => {
    setExpression('');
    setLastExpression('');
    setJustEvaluated(false);
    setErrorMsg(null);
    setHistoryCursor(-1);
  }, []);

  const backspace = useCallback(() => {
    setErrorMsg(null);
    if (justEvaluated) {
      clearAll();
      return;
    }
    setExpression((prev) => {
      if (!prev) return '';
      // Remove trailing function name + '(' cleanly if present
      const fnMatch = prev.match(/(asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|log|ln|sqrt|cbrt|abs|exp)\($/);
      if (fnMatch) {
        return prev.slice(0, -fnMatch[0].length);
      }
      return prev.slice(0, -1);
    });
  }, [justEvaluated, clearAll]);

  const appendDigit = useCallback(
    (digit: string) => {
      setErrorMsg(null);
      setHistoryCursor(-1);
      if (justEvaluated) {
        setExpression(digit === '.' ? '0.' : digit);
        setLastExpression('');
        setJustEvaluated(false);
        return;
      }
      if (digit === '.') {
        const lastNumber = expression.split(/[+\-×÷*/^()%]/).pop() ?? '';
        if (lastNumber.includes('.')) return;
        setExpression((prev) => (lastNumber === '' ? prev + '0.' : prev + '.'));
        return;
      }
      setExpression((prev) => {
        if (prev === '0') return digit;
        return prev + digit;
      });
    },
    [expression, justEvaluated]
  );

  const appendOperator = useCallback(
    (op: string) => {
      setErrorMsg(null);
      setHistoryCursor(-1);
      if (justEvaluated) {
        setJustEvaluated(false);
        setLastExpression('');
      }
      setExpression((prev) => {
        if (!prev) {
          return op === '−' || op === '-' ? '−' : '0' + op;
        }
        // Replace trailing binary operator if pressed consecutively
        if (/[+\-−×÷*/^]$/.test(prev) && op !== '−') {
          return prev.slice(0, -1) + op;
        }
        if (/[+\-−]$/.test(prev) && op === '−') {
          return prev.slice(0, -1) + op;
        }
        return prev + op;
      });
    },
    [justEvaluated]
  );

  const appendToken = useCallback(
    (token: string) => {
      setErrorMsg(null);
      setHistoryCursor(-1);
      if (justEvaluated) {
        setExpression(token);
        setLastExpression('');
        setJustEvaluated(false);
        return;
      }
      setExpression((prev) => prev + token);
    },
    [justEvaluated]
  );

  const appendSuffix = useCallback(
    (suffix: string) => {
      setErrorMsg(null);
      setHistoryCursor(-1);
      if (justEvaluated) {
        setJustEvaluated(false);
      }
      setExpression((prev) => (prev ? prev + suffix : '0' + suffix));
    },
    [justEvaluated]
  );

  const toggleSign = useCallback(() => {
    setErrorMsg(null);
    if (!expression) {
      setExpression('−');
      return;
    }
    if (justEvaluated) {
      setJustEvaluated(false);
    }
    setExpression((prev) => {
      if (prev.startsWith('−') && !/[+×÷*/^]/.test(prev.slice(1))) {
        return prev.slice(1);
      }
      if (prev.startsWith('-') && !/[+×÷*/^]/.test(prev.slice(1))) {
        return prev.slice(1);
      }
      if (!/[+\-−×÷*/^()]/.test(prev)) {
        return '−' + prev;
      }
      return `−(${prev})`;
    });
  }, [expression, justEvaluated]);

  const evaluate = useCallback(() => {
    if (!expression.trim()) return;
    try {
      const value = evaluateExpression(expression, angleUnit);
      const formatted = formatNumber(value);
      const cleanNumeric = String(Number(value.toPrecision(12)));
      const displayExpr = prettyFormatInput(expression);

      onRecordHistory({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        expression: displayExpr,
        result: formatted,
        timestamp: Date.now(),
        mode,
      });

      setLastExpression(displayExpr + ' =');
      setExpression(cleanNumeric);
      setJustEvaluated(true);
      setErrorMsg(null);
      setHistoryCursor(-1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid expression');
    }
  }, [expression, angleUnit, mode, onRecordHistory]);

  const getCurrentNumericValue = (): number | null => {
    if (!expression.trim()) return 0;
    try {
      return evaluateExpression(expression, angleUnit);
    } catch {
      return null;
    }
  };

  const handleMemory = (action: 'MC' | 'MR' | 'M+' | 'M-' | 'MS') => {
    setErrorMsg(null);
    if (action === 'MC') {
      onMemoryChange(null);
      return;
    }
    if (action === 'MR') {
      if (memory !== null) {
        const str = String(Number(memory.toPrecision(12)));
        setExpression((prev) => (justEvaluated || !prev ? str : prev + str));
        setJustEvaluated(false);
      }
      return;
    }
    const current = getCurrentNumericValue();
    if (current === null) {
      setErrorMsg('Cannot store invalid expression');
      return;
    }
    if (action === 'MS') {
      onMemoryChange(current);
    } else if (action === 'M+') {
      onMemoryChange((memory ?? 0) + current);
    } else if (action === 'M-') {
      onMemoryChange((memory ?? 0) - current);
    }
  };

  const handleReciprocal = () => {
    setErrorMsg(null);
    if (!expression.trim()) return;
    setExpression((prev) => `1÷(${prev})`);
    setJustEvaluated(false);
  };

  const handleCopy = async () => {
    const preview = tryEvaluatePreview(expression, angleUnit);
    const toCopy = justEvaluated
      ? formatNumber(Number(expression))
      : preview || prettyFormatInput(expression) || '0';
    try {
      await navigator.clipboard.writeText(toCopy.replace(/,/g, ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  // Global keyboard shortcuts scoped to active calculator mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        appendDigit('.');
      } else if (e.key === '+') {
        e.preventDefault();
        appendOperator('+');
      } else if (e.key === '-') {
        e.preventDefault();
        appendOperator('−');
      } else if (e.key === '*') {
        e.preventDefault();
        appendOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        appendOperator('÷');
      } else if (e.key === '^') {
        e.preventDefault();
        appendOperator('^');
      } else if (e.key === '%') {
        e.preventDefault();
        appendSuffix('%');
      } else if (e.key === '!') {
        e.preventDefault();
        appendSuffix('!');
      } else if (e.key === '(' || e.key === ')') {
        e.preventDefault();
        appendToken(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        evaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        clearAll();
      } else if (e.key === 'ArrowUp' && history.length > 0) {
        e.preventDefault();
        const nextIdx = Math.min(historyCursor + 1, history.length - 1);
        setHistoryCursor(nextIdx);
        setExpression(history[nextIdx].expression);
        setLastExpression('');
        setJustEvaluated(false);
        setErrorMsg(null);
      } else if (e.key === 'ArrowDown' && historyCursor >= 0) {
        e.preventDefault();
        const nextIdx = historyCursor - 1;
        setHistoryCursor(nextIdx);
        if (nextIdx < 0) {
          setExpression('');
        } else {
          setExpression(history[nextIdx].expression);
        }
        setJustEvaluated(false);
        setErrorMsg(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    appendDigit,
    appendOperator,
    appendSuffix,
    appendToken,
    backspace,
    clearAll,
    evaluate,
    history,
    historyCursor,
  ]);

  const livePreview = !justEvaluated && !errorMsg ? tryEvaluatePreview(expression, angleUnit) : null;

  const displayText = (() => {
    if (!expression) return '0';
    if (justEvaluated) {
      const n = Number(expression);
      return Number.isFinite(n) ? formatNumber(n) : expression;
    }
    return prettyFormatInput(expression);
  })();

  const displaySizeClass =
    displayText.length > 20
      ? 'text-2xl sm:text-3xl'
      : displayText.length > 13
        ? 'text-3xl sm:text-4xl'
        : 'text-4xl sm:text-5xl';

  const keyBase =
    'flex items-center justify-center rounded-xl font-medium transition-all duration-100 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E1F] active:scale-[0.97] whitespace-nowrap shrink-0';

  const numKey = `${keyBase} bg-white dark:bg-[#1E2329] text-[#14171A] dark:text-[#F1F5F9] border border-[#E3E6EC] dark:border-[#2C333B] hover:bg-[#F7F8FA] dark:hover:bg-[#252B33] text-xl sm:text-[22px] font-mono tabular-nums`;

  const opKey = `${keyBase} bg-[#ECEEF2] dark:bg-[#242A32] text-[#14171A] dark:text-[#F1F5F9] border border-[#E0E3E9] dark:border-[#303741] hover:bg-[#E2E5EB] dark:hover:bg-[#2C333D] text-xl font-mono`;

  const fnKey = `${keyBase} bg-[#F5F6F8] dark:bg-[#1A1F25] text-[#475569] dark:text-[#CBD5E1] border border-[#E5E7EB] dark:border-[#282E36] hover:bg-[#EAECEF] dark:hover:bg-[#232931] text-[13px] sm:text-sm font-mono`;

  const utilKey = `${keyBase} bg-[#ECEEF2] dark:bg-[#242A32] text-[#334155] dark:text-[#E2E8F0] border border-[#E0E3E9] dark:border-[#303741] hover:bg-[#E2E5EB] dark:hover:bg-[#2C333D] text-sm font-semibold`;

  const equalsKey = `${keyBase} bg-[#D94E1F] hover:bg-[#C24319] dark:bg-[#E35627] dark:hover:bg-[#CF491C] text-white text-2xl font-mono shadow-sm`;

  return (
    <div className="bg-white dark:bg-[#161A1F] border border-[#E2E5EA] dark:border-[#262C34] rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
      {/* Instrument readout screen */}
      <div className="bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E4E7EC] dark:border-[#242A32] rounded-xl px-5 py-4 sm:py-5 flex flex-col justify-between min-h-[156px]">
        <div className="flex items-center justify-between gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <div className="flex items-center gap-3 min-w-0">
            {isScientific && (
              <div
                className="flex items-center p-0.5 bg-[#E6E9EE] dark:bg-[#1D2229] rounded-md"
                role="group"
                aria-label="Angle unit"
              >
                {(['DEG', 'RAD'] as AngleUnit[]).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => onAngleUnitChange(unit)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      angleUnit === unit
                        ? 'bg-white dark:bg-[#2A313A] text-[#14171A] dark:text-white shadow-xs'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            )}
            {memory !== null && (
              <span className="font-mono tabular-nums text-[#D94E1F] dark:text-[#F07144] font-medium truncate">
                M {formatNumber(memory)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label="Copy displayed result"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                <span className="text-[#15803D] dark:text-[#4ADE80]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-col items-end gap-1.5 mt-4 overflow-hidden">
          <div className="min-h-[20px] text-sm font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8] truncate max-w-full">
            {lastExpression}
          </div>

          <div
            className={`w-full text-right font-mono font-medium tabular-nums tracking-tight text-[#14171A] dark:text-[#F8FAFC] leading-tight overflow-x-auto tape-scroll whitespace-nowrap ${displaySizeClass}`}
            role="status"
            aria-live="polite"
          >
            {displayText}
          </div>

          <div className="min-h-[22px] flex items-center justify-end w-full">
            {errorMsg ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </span>
            ) : livePreview ? (
              <span className="text-sm font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                = {livePreview}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Memory row */}
      <div className="grid grid-cols-5 gap-2">
        {(['MC', 'MR', 'M+', 'M-', 'MS'] as const).map((memBtn) => {
          const disabled = (memBtn === 'MC' || memBtn === 'MR') && memory === null;
          return (
            <button
              key={memBtn}
              type="button"
              onClick={() => handleMemory(memBtn)}
              disabled={disabled}
              className={`h-9 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E1F] ${
                disabled
                  ? 'text-[#94A3B8] dark:text-[#475569] cursor-not-allowed bg-transparent'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F2F4F7] dark:hover:bg-[#21262D] cursor-pointer'
              }`}
            >
              {memBtn}
            </button>
          );
        })}
      </div>

      {/* Scientific function strip */}
      {isScientific && (
        <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setIsSecond((prev) => !prev)}
            className={`${fnKey} h-11 sm:h-12 ${
              isSecond
                ? '!bg-[#D94E1F]/10 !text-[#D94E1F] !border-[#D94E1F]/40 dark:!bg-[#E35627]/15 dark:!text-[#F5855C]'
                : ''
            }`}
          >
            2nd
          </button>
          <button
            type="button"
            onClick={() => appendToken(isSecond ? 'asin(' : 'sin(')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            {isSecond ? 'sin⁻¹' : 'sin'}
          </button>
          <button
            type="button"
            onClick={() => appendToken(isSecond ? 'acos(' : 'cos(')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            {isSecond ? 'cos⁻¹' : 'cos'}
          </button>
          <button
            type="button"
            onClick={() => appendToken(isSecond ? 'atan(' : 'tan(')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            {isSecond ? 'tan⁻¹' : 'tan'}
          </button>
          <button
            type="button"
            onClick={() => appendToken('π')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            π
          </button>

          <button
            type="button"
            onClick={() => appendSuffix(isSecond ? '³' : '²')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            {isSecond ? 'x³' : 'x²'}
          </button>
          <button
            type="button"
            onClick={() => appendToken(isSecond ? 'cbrt(' : 'sqrt(')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            {isSecond ? '∛x' : '√x'}
          </button>
          <button
            type="button"
            onClick={() => appendOperator('^')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            xʸ
          </button>
          <button
            type="button"
            onClick={() => appendToken(isSecond ? '10^(' : 'log(')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            {isSecond ? '10ˣ' : 'log'}
          </button>
          <button
            type="button"
            onClick={() => appendToken(isSecond ? 'exp(' : 'ln(')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            {isSecond ? 'eˣ' : 'ln'}
          </button>

          <button
            type="button"
            onClick={() => appendToken('(')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            (
          </button>
          <button
            type="button"
            onClick={() => appendToken(')')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            )
          </button>
          <button
            type="button"
            onClick={() => appendSuffix('!')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            n!
          </button>
          <button
            type="button"
            onClick={handleReciprocal}
            className={`${fnKey} h-11 sm:h-12`}
          >
            1/x
          </button>
          <button
            type="button"
            onClick={() => appendToken('e')}
            className={`${fnKey} h-11 sm:h-12`}
          >
            e
          </button>
        </div>
      )}

      {/* Primary keypad */}
      <div className="grid grid-cols-4 gap-2.5">
        <button type="button" onClick={clearAll} className={`${utilKey} h-14 sm:h-16`}>
          AC
        </button>
        <button
          type="button"
          onClick={backspace}
          className={`${utilKey} h-14 sm:h-16`}
          aria-label="Backspace"
        >
          <Delete className="w-5 h-5" />
        </button>
        <button type="button" onClick={() => appendSuffix('%')} className={`${opKey} h-14 sm:h-16`}>
          %
        </button>
        <button type="button" onClick={() => appendOperator('÷')} className={`${opKey} h-14 sm:h-16`}>
          ÷
        </button>

        <button type="button" onClick={() => appendDigit('7')} className={`${numKey} h-14 sm:h-16`}>
          7
        </button>
        <button type="button" onClick={() => appendDigit('8')} className={`${numKey} h-14 sm:h-16`}>
          8
        </button>
        <button type="button" onClick={() => appendDigit('9')} className={`${numKey} h-14 sm:h-16`}>
          9
        </button>
        <button type="button" onClick={() => appendOperator('×')} className={`${opKey} h-14 sm:h-16`}>
          ×
        </button>

        <button type="button" onClick={() => appendDigit('4')} className={`${numKey} h-14 sm:h-16`}>
          4
        </button>
        <button type="button" onClick={() => appendDigit('5')} className={`${numKey} h-14 sm:h-16`}>
          5
        </button>
        <button type="button" onClick={() => appendDigit('6')} className={`${numKey} h-14 sm:h-16`}>
          6
        </button>
        <button type="button" onClick={() => appendOperator('−')} className={`${opKey} h-14 sm:h-16`}>
          −
        </button>

        <button type="button" onClick={() => appendDigit('1')} className={`${numKey} h-14 sm:h-16`}>
          1
        </button>
        <button type="button" onClick={() => appendDigit('2')} className={`${numKey} h-14 sm:h-16`}>
          2
        </button>
        <button type="button" onClick={() => appendDigit('3')} className={`${numKey} h-14 sm:h-16`}>
          3
        </button>
        <button type="button" onClick={() => appendOperator('+')} className={`${opKey} h-14 sm:h-16`}>
          +
        </button>

        <button type="button" onClick={toggleSign} className={`${numKey} h-14 sm:h-16 !text-lg`}>
          +/−
        </button>
        <button type="button" onClick={() => appendDigit('0')} className={`${numKey} h-14 sm:h-16`}>
          0
        </button>
        <button type="button" onClick={() => appendDigit('.')} className={`${numKey} h-14 sm:h-16`}>
          .
        </button>
        <button type="button" onClick={evaluate} className={`${equalsKey} h-14 sm:h-16`}>
          =
        </button>
      </div>

      {/* Subtle keyboard hint footer */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#8692A3]">
        <span>Keyboard supported · Enter evaluates · Esc clears</span>
        <span>↑ ↓ recall history</span>
      </div>
    </div>
  );
}
