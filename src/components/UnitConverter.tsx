import { useState, useMemo } from 'react';
import { ArrowLeftRight, Copy, Check } from 'lucide-react';
import {
  UNIT_CATEGORIES,
  UnitCategory,
  convertUnit,
  formatConvertedValue,
} from '../lib/unitConverter';

export function UnitConverter() {
  const [categoryId, setCategoryId] = useState<UnitCategory>('length');
  const [fromUnitId, setFromUnitId] = useState('km');
  const [toUnitId, setToUnitId] = useState('mi');
  const [fromValue, setFromValue] = useState('10');
  const [copied, setCopied] = useState(false);

  const category = useMemo(
    () => UNIT_CATEGORIES.find((c) => c.id === categoryId) ?? UNIT_CATEGORIES[0],
    [categoryId]
  );

  const fromUnit = useMemo(
    () => category.units.find((u) => u.id === fromUnitId) ?? category.units[0],
    [category, fromUnitId]
  );

  const toUnit = useMemo(
    () => category.units.find((u) => u.id === toUnitId) ?? category.units[1] ?? category.units[0],
    [category, toUnitId]
  );

  const numericFrom = Number(fromValue);
  const hasValidFrom = fromValue.trim() !== '' && Number.isFinite(numericFrom);

  const convertedNumeric = useMemo(() => {
    if (!hasValidFrom) return NaN;
    return convertUnit(numericFrom, fromUnit, toUnit);
  }, [hasValidFrom, numericFrom, fromUnit, toUnit]);

  const toDisplayValue = hasValidFrom ? formatConvertedValue(convertedNumeric) : '';

  const handleCategoryChange = (nextId: UnitCategory) => {
    const nextCat = UNIT_CATEGORIES.find((c) => c.id === nextId);
    if (!nextCat) return;
    setCategoryId(nextId);
    const [pairFrom, pairTo] = nextCat.commonPairs[0] ?? [
      nextCat.units[0].id,
      nextCat.units[1].id,
    ];
    setFromUnitId(pairFrom);
    setToUnitId(pairTo);
  };

  const handleReverseInput = (nextTo: string) => {
    if (nextTo.trim() === '') {
      setFromValue('');
      return;
    }
    const parsed = Number(nextTo);
    if (!Number.isFinite(parsed)) return;
    const reversed = convertUnit(parsed, toUnit, fromUnit);
    setFromValue(String(Number(reversed.toPrecision(8))));
  };

  const handleSwap = () => {
    setFromUnitId(toUnitId);
    setToUnitId(fromUnitId);
    if (hasValidFrom && Number.isFinite(convertedNumeric)) {
      setFromValue(String(Number(convertedNumeric.toPrecision(8))));
    }
  };

  const unitFactorSummary = useMemo(() => {
    const one = convertUnit(1, fromUnit, toUnit);
    return `1 ${fromUnit.symbol} = ${formatConvertedValue(one)} ${toUnit.symbol}`;
  }, [fromUnit, toUnit]);

  const handleCopy = async () => {
    if (!hasValidFrom) return;
    try {
      await navigator.clipboard.writeText(String(Number(convertedNumeric.toPrecision(10))));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const quickReferenceRows = useMemo(() => {
    const samples = categoryId === 'temperature' ? [-10, 0, 20, 37, 100] : [1, 5, 10, 25, 50, 100];
    return samples.map((val) => ({
      from: val,
      to: convertUnit(val, fromUnit, toUnit),
    }));
  }, [categoryId, fromUnit, toUnit]);

  return (
    <div className="bg-white dark:bg-[#161A1F] border border-[#E2E5EA] dark:border-[#262C34] rounded-2xl p-5 sm:p-7 flex flex-col gap-7">
      {/* Category segmented control */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F3F6] dark:bg-[#0F1216] rounded-xl w-fit max-w-full">
        {UNIT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryChange(cat.id)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              categoryId === cat.id
                ? 'bg-white dark:bg-[#232932] text-[#14171A] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Bidirectional converter fields */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 md:gap-5 items-end">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="unit-from-select"
            className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
          >
            From
          </label>
          <select
            id="unit-from-select"
            value={fromUnitId}
            onChange={(e) => setFromUnitId(e.target.value)}
            className="h-11 rounded-xl bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E2E5EA] dark:border-[#2A313A] px-3.5 text-sm font-medium text-[#14171A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#D94E1F] cursor-pointer"
          >
            {category.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
          <input
            type="number"
            step="any"
            value={fromValue}
            onChange={(e) => setFromValue(e.target.value)}
            placeholder="0"
            aria-label={`Value in ${fromUnit.label}`}
            className="h-16 rounded-xl bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E2E5EA] dark:border-[#2A313A] px-4 text-right text-2xl sm:text-3xl font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#D94E1F]"
          />
        </div>

        <button
          type="button"
          onClick={handleSwap}
          className="h-12 w-12 md:mb-2 rounded-xl bg-[#ECEEF2] dark:bg-[#232932] hover:bg-[#E1E5EB] dark:hover:bg-[#2D3540] border border-[#DCE0E7] dark:border-[#313944] text-[#14171A] dark:text-[#F1F5F9] flex items-center justify-center transition-all active:scale-95 cursor-pointer self-center md:self-end shrink-0"
          aria-label="Swap units"
          title="Swap units"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="unit-to-select"
              className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
            >
              To
            </label>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!hasValidFrom}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white disabled:opacity-40 cursor-pointer"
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
          <select
            id="unit-to-select"
            value={toUnitId}
            onChange={(e) => setToUnitId(e.target.value)}
            className="h-11 rounded-xl bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E2E5EA] dark:border-[#2A313A] px-3.5 text-sm font-medium text-[#14171A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#D94E1F] cursor-pointer"
          >
            {category.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
          <input
            type="number"
            step="any"
            value={
              hasValidFrom && Number.isFinite(convertedNumeric)
                ? String(Number(convertedNumeric.toPrecision(8)))
                : ''
            }
            onChange={(e) => handleReverseInput(e.target.value)}
            placeholder="0"
            aria-label={`Value in ${toUnit.label}`}
            className="h-16 rounded-xl bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E2E5EA] dark:border-[#2A313A] px-4 text-right text-2xl sm:text-3xl font-mono font-medium tabular-nums text-[#D94E1F] dark:text-[#F07144] focus:outline-none focus:ring-2 focus:ring-[#D94E1F]"
          />
        </div>
      </div>

      {/* Summary readout line */}
      <div className="pt-4 border-t border-[#ECEEF2] dark:border-[#232830] flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="font-mono tabular-nums text-[#14171A] dark:text-[#F1F5F9]">
          {hasValidFrom
            ? `${fromValue} ${fromUnit.symbol} = ${toDisplayValue} ${toUnit.symbol}`
            : 'Enter a numeric value above to convert'}
        </span>
        <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
          {unitFactorSummary}
        </span>
      </div>

      {/* Quick presets and reference table */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-6 pt-2">
        <div>
          <h3 className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-3">
            Reference Table ({fromUnit.symbol} to {toUnit.symbol})
          </h3>
          <div className="border border-[#ECEEF2] dark:border-[#232830] rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F6F7F9] dark:bg-[#11151A] text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-2.5 px-4 text-left font-medium">{fromUnit.label}</th>
                  <th className="py-2.5 px-4 text-right font-medium">{toUnit.label}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F6] dark:divide-[#20262E] font-mono tabular-nums">
                {quickReferenceRows.map((row) => (
                  <tr
                    key={row.from}
                    onClick={() => setFromValue(String(row.from))}
                    className="hover:bg-[#F7F8FA] dark:hover:bg-[#1B2027] transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-4 text-[#14171A] dark:text-[#E2E8F0]">
                      {row.from} {fromUnit.symbol}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#475569] dark:text-[#CBD5E1]">
                      {formatConvertedValue(row.to)} {toUnit.symbol}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-3">
            Common Pairs
          </h3>
          <div className="flex flex-col gap-2">
            {category.commonPairs.map(([pFrom, pTo]) => {
              const u1 = category.units.find((u) => u.id === pFrom);
              const u2 = category.units.find((u) => u.id === pTo);
              if (!u1 || !u2) return null;
              const active = fromUnitId === pFrom && toUnitId === pTo;
              return (
                <button
                  key={`${pFrom}-${pTo}`}
                  type="button"
                  onClick={() => {
                    setFromUnitId(pFrom);
                    setToUnitId(pTo);
                  }}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D94E1F]/10 border-[#D94E1F]/40 text-[#D94E1F] dark:bg-[#E35627]/15 dark:text-[#F5855C] font-medium'
                      : 'bg-[#F8F9FB] dark:bg-[#12161B] border-[#E6E9EE] dark:border-[#242A32] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2128]'
                  }`}
                >
                  <span>
                    {u1.label} to {u2.label}
                  </span>
                  <span className="font-mono text-xs opacity-75">
                    {u1.symbol} → {u2.symbol}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
