import { useState, useMemo } from 'react';

type FinanceTab = 'loan' | 'compound' | 'tip';

function formatCurrency(val: number): string {
  if (!Number.isFinite(val)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export function FinanceCalculator() {
  const [tab, setTab] = useState<FinanceTab>('loan');

  return (
    <div className="bg-white dark:bg-[#161A1F] border border-[#E2E5EA] dark:border-[#262C34] rounded-2xl p-5 sm:p-7 flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F3F6] dark:bg-[#0F1216] rounded-xl w-fit">
        {(
          [
            { id: 'loan', label: 'Loan & Mortgage' },
            { id: 'compound', label: 'Compound Interest' },
            { id: 'tip', label: 'Tip & Split' },
          ] as Array<{ id: FinanceTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-white dark:bg-[#232932] text-[#14171A] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#14171A] dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'loan' && <LoanPanel />}
      {tab === 'compound' && <CompoundPanel />}
      {tab === 'tip' && <TipPanel />}
    </div>
  );
}

function LoanPanel() {
  const [price, setPrice] = useState('350000');
  const [downPayment, setDownPayment] = useState('70000');
  const [annualRate, setAnnualRate] = useState('6.25');
  const [years, setYears] = useState('30');

  const results = useMemo(() => {
    const p = Math.max(0, (Number(price) || 0) - (Number(downPayment) || 0));
    const r = Math.max(0, Number(annualRate) || 0) / 100 / 12;
    const n = Math.max(1, Math.round((Number(years) || 1) * 12));

    const monthlyPayment =
      r === 0 ? p / n : (p * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1);
    const totalPaid = monthlyPayment * n;
    const totalInterest = Math.max(0, totalPaid - p);
    const principalShare = totalPaid > 0 ? (p / totalPaid) * 100 : 100;

    // Yearly amortization schedule (up to 40 years)
    const schedule: Array<{
      year: number;
      principalPaid: number;
      interestPaid: number;
      balance: number;
    }> = [];
    let balance = p;
    const totalYears = Math.min(40, Math.ceil(n / 12));
    for (let y = 1; y <= totalYears; y++) {
      let yrPrincipal = 0;
      let yrInterest = 0;
      for (let m = 0; m < 12; m++) {
        if (balance <= 0.01) break;
        const interest = balance * r;
        const principalPart = Math.min(balance, monthlyPayment - interest);
        yrInterest += interest;
        yrPrincipal += principalPart;
        balance -= principalPart;
      }
      schedule.push({
        year: y,
        principalPaid: yrPrincipal,
        interestPaid: yrInterest,
        balance: Math.max(0, balance),
      });
    }

    return { principal: p, monthlyPayment, totalPaid, totalInterest, principalShare, schedule };
  }, [price, downPayment, annualRate, years]);

  const inputClass =
    'h-11 w-full rounded-xl bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E2E5EA] dark:border-[#2A313A] px-3.5 text-sm font-mono tabular-nums text-[#14171A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#D94E1F]';

  return (
    <div className="flex flex-col gap-7">
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-7">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="loan-price" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Loan Amount / Price ($)
            </label>
            <input
              id="loan-price"
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="loan-down" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Down Payment ($)
            </label>
            <input
              id="loan-down"
              type="number"
              min="0"
              value={downPayment}
              onChange={(e) => setDownPayment(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="loan-rate" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Interest Rate (%)
              </label>
              <input
                id="loan-rate"
                type="number"
                step="0.05"
                min="0"
                value={annualRate}
                onChange={(e) => setAnnualRate(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="loan-years" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Term (Years)
              </label>
              <input
                id="loan-years"
                type="number"
                min="1"
                max="40"
                value={years}
                onChange={(e) => setYears(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 border-t lg:border-t-0 lg:border-l border-[#ECEEF2] dark:border-[#232830] pt-6 lg:pt-0 lg:pl-7">
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Estimated Monthly Payment
            </p>
            <p className="text-4xl sm:text-5xl font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F8FAFC] mt-1">
              {formatCurrency(results.monthlyPayment)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#ECEEF2] dark:border-[#232830]">
            <div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Principal</p>
              <p className="text-sm sm:text-base font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F1F5F9] mt-0.5">
                {formatCurrency(results.principal)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Interest</p>
              <p className="text-sm sm:text-base font-mono font-medium tabular-nums text-[#D94E1F] dark:text-[#F07144] mt-0.5">
                {formatCurrency(results.totalInterest)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Cost</p>
              <p className="text-sm sm:text-base font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F1F5F9] mt-0.5">
                {formatCurrency(results.totalPaid)}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#ECEEF2] dark:bg-[#232932]">
              <div
                className="h-full bg-[#1E293B] dark:bg-[#94A3B8] transition-all duration-200"
                style={{ width: `${results.principalShare}%` }}
              />
              <div
                className="h-full bg-[#D94E1F] dark:bg-[#E35627] transition-all duration-200"
                style={{ width: `${100 - results.principalShare}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              <span>Principal ({results.principalShare.toFixed(1)}%)</span>
              <span>Interest ({(100 - results.principalShare).toFixed(1)}%)</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-3">
          Annual Amortization Schedule
        </h3>
        <div className="border border-[#ECEEF2] dark:border-[#232830] rounded-xl overflow-x-auto max-h-[260px] tape-scroll">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-[#F6F7F9] dark:bg-[#11151A] text-xs text-[#64748B] dark:text-[#94A3B8]">
              <tr>
                <th className="py-2.5 px-4 text-left font-medium">Year</th>
                <th className="py-2.5 px-4 text-right font-medium">Principal Paid</th>
                <th className="py-2.5 px-4 text-right font-medium">Interest Paid</th>
                <th className="py-2.5 px-4 text-right font-medium">Remaining Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F6] dark:divide-[#20262E] font-mono tabular-nums">
              {results.schedule.map((row) => (
                <tr key={row.year} className="hover:bg-[#F7F8FA] dark:hover:bg-[#1B2027]">
                  <td className="py-2 px-4 text-[#14171A] dark:text-[#E2E8F0]">{row.year}</td>
                  <td className="py-2 px-4 text-right text-[#334155] dark:text-[#CBD5E1]">
                    {formatCurrency(row.principalPaid)}
                  </td>
                  <td className="py-2 px-4 text-right text-[#D94E1F] dark:text-[#F07144]">
                    {formatCurrency(row.interestPaid)}
                  </td>
                  <td className="py-2 px-4 text-right text-[#14171A] dark:text-[#F1F5F9]">
                    {formatCurrency(row.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function CompoundPanel() {
  const [initial, setInitial] = useState('10000');
  const [monthly, setMonthly] = useState('400');
  const [rate, setRate] = useState('7');
  const [years, setYears] = useState('15');
  const [frequency, setFrequency] = useState('12');

  const results = useMemo(() => {
    const p0 = Math.max(0, Number(initial) || 0);
    const pmt = Math.max(0, Number(monthly) || 0);
    const r = Math.max(0, Number(rate) || 0) / 100;
    const t = Math.max(1, Math.min(50, Math.round(Number(years) || 1)));
    const compPerYear = Math.max(1, Number(frequency) || 12);

    const schedule: Array<{ year: number; contributed: number; interest: number; balance: number }> = [];
    let balance = p0;
    let contributed = p0;

    // Simulate monthly with periodic compounding approximation matching chosen frequency
    for (let y = 1; y <= t; y++) {
      const ratePerComp = r / compPerYear;
      const monthsPerComp = 12 / compPerYear;
      for (let m = 1; m <= 12; m++) {
        balance += pmt;
        contributed += pmt;
        if (m % monthsPerComp === 0 || monthsPerComp < 1) {
          balance *= monthsPerComp < 1 ? Math.pow(1 + ratePerComp, 1 / monthsPerComp) : 1 + ratePerComp;
        }
      }
      schedule.push({
        year: y,
        contributed,
        interest: Math.max(0, balance - contributed),
        balance,
      });
    }

    const finalBalance = balance;
    const totalInterest = Math.max(0, finalBalance - contributed);
    const contributedShare = finalBalance > 0 ? (contributed / finalBalance) * 100 : 100;

    return { finalBalance, contributed, totalInterest, contributedShare, schedule };
  }, [initial, monthly, rate, years, frequency]);

  const inputClass =
    'h-11 w-full rounded-xl bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E2E5EA] dark:border-[#2A313A] px-3.5 text-sm font-mono tabular-nums text-[#14171A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#D94E1F]';

  return (
    <div className="flex flex-col gap-7">
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-7">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="cmp-initial" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Initial Deposit ($)
            </label>
            <input
              id="cmp-initial"
              type="number"
              min="0"
              value={initial}
              onChange={(e) => setInitial(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="cmp-monthly" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Monthly Contribution ($)
            </label>
            <input
              id="cmp-monthly"
              type="number"
              min="0"
              value={monthly}
              onChange={(e) => setMonthly(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="cmp-rate" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Annual Rate (%)
              </label>
              <input
                id="cmp-rate"
                type="number"
                step="0.1"
                min="0"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="cmp-years" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Years
              </label>
              <input
                id="cmp-years"
                type="number"
                min="1"
                max="50"
                value={years}
                onChange={(e) => setYears(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="cmp-freq" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Compounding Frequency
            </label>
            <select
              id="cmp-freq"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="h-11 w-full rounded-xl bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E2E5EA] dark:border-[#2A313A] px-3.5 text-sm font-medium text-[#14171A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#D94E1F] cursor-pointer"
            >
              <option value="12">Monthly (12 / year)</option>
              <option value="4">Quarterly (4 / year)</option>
              <option value="1">Annually (1 / year)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 border-t lg:border-t-0 lg:border-l border-[#ECEEF2] dark:border-[#232830] pt-6 lg:pt-0 lg:pl-7">
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Projected Future Balance
            </p>
            <p className="text-4xl sm:text-5xl font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F8FAFC] mt-1">
              {formatCurrency(results.finalBalance)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#ECEEF2] dark:border-[#232830]">
            <div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Contributed</p>
              <p className="text-base sm:text-lg font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F1F5F9] mt-0.5">
                {formatCurrency(results.contributed)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Interest Earned</p>
              <p className="text-base sm:text-lg font-mono font-medium tabular-nums text-[#D94E1F] dark:text-[#F07144] mt-0.5">
                {formatCurrency(results.totalInterest)}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#ECEEF2] dark:bg-[#232932]">
              <div
                className="h-full bg-[#1E293B] dark:bg-[#94A3B8] transition-all duration-200"
                style={{ width: `${results.contributedShare}%` }}
              />
              <div
                className="h-full bg-[#D94E1F] dark:bg-[#E35627] transition-all duration-200"
                style={{ width: `${100 - results.contributedShare}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              <span>Contributions ({results.contributedShare.toFixed(1)}%)</span>
              <span>Interest ({(100 - results.contributedShare).toFixed(1)}%)</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-3">
          Year-by-Year Growth
        </h3>
        <div className="border border-[#ECEEF2] dark:border-[#232830] rounded-xl overflow-x-auto max-h-[260px] tape-scroll">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-[#F6F7F9] dark:bg-[#11151A] text-xs text-[#64748B] dark:text-[#94A3B8]">
              <tr>
                <th className="py-2.5 px-4 text-left font-medium">Year</th>
                <th className="py-2.5 px-4 text-right font-medium">Contributed</th>
                <th className="py-2.5 px-4 text-right font-medium">Interest Earned</th>
                <th className="py-2.5 px-4 text-right font-medium">Ending Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F6] dark:divide-[#20262E] font-mono tabular-nums">
              {results.schedule.map((row) => (
                <tr key={row.year} className="hover:bg-[#F7F8FA] dark:hover:bg-[#1B2027]">
                  <td className="py-2 px-4 text-[#14171A] dark:text-[#E2E8F0]">{row.year}</td>
                  <td className="py-2 px-4 text-right text-[#334155] dark:text-[#CBD5E1]">
                    {formatCurrency(row.contributed)}
                  </td>
                  <td className="py-2 px-4 text-right text-[#D94E1F] dark:text-[#F07144]">
                    {formatCurrency(row.interest)}
                  </td>
                  <td className="py-2 px-4 text-right text-[#14171A] dark:text-[#F1F5F9]">
                    {formatCurrency(row.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function TipPanel() {
  const [bill, setBill] = useState('84.50');
  const [tipPercent, setTipPercent] = useState(18);
  const [people, setPeople] = useState(2);

  const numericBill = Math.max(0, Number(bill) || 0);
  const tipAmount = (numericBill * Math.max(0, tipPercent)) / 100;
  const grandTotal = numericBill + tipAmount;
  const splitCount = Math.max(1, people);
  const tipPerPerson = tipAmount / splitCount;
  const totalPerPerson = grandTotal / splitCount;

  const presets = [10, 15, 18, 20, 25];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-7">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tip-bill" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Bill Subtotal ($)
          </label>
          <input
            id="tip-bill"
            type="number"
            min="0"
            step="0.01"
            value={bill}
            onChange={(e) => setBill(e.target.value)}
            className="h-12 w-full rounded-xl bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E2E5EA] dark:border-[#2A313A] px-3.5 text-lg font-mono tabular-nums text-[#14171A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#D94E1F]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#64748B] dark:text-[#94A3B8]">Tip Percentage</span>
            <span className="font-mono font-semibold tabular-nums text-[#14171A] dark:text-[#F1F5F9]">
              {tipPercent}%
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {presets.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTipPercent(p)}
                className={`h-10 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                  tipPercent === p
                    ? 'bg-[#D94E1F] text-white'
                    : 'bg-[#F1F3F6] dark:bg-[#1F252E] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E5E7EB] dark:hover:bg-[#29303B]'
                }`}
              >
                {p}%
              </button>
            ))}
          </div>
          <input
            type="range"
            min="0"
            max="40"
            value={tipPercent}
            onChange={(e) => setTipPercent(Number(e.target.value))}
            aria-label="Custom tip percentage"
            className="accent-[#D94E1F] mt-1 cursor-pointer"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Split Between
          </span>
          <div className="flex items-center justify-between h-12 rounded-xl bg-[#F6F7F9] dark:bg-[#0F1216] border border-[#E2E5EA] dark:border-[#2A313A] px-2">
            <button
              type="button"
              onClick={() => setPeople((prev) => Math.max(1, prev - 1))}
              className="h-8 w-8 rounded-lg bg-white dark:bg-[#232932] border border-[#E2E5EA] dark:border-[#313944] text-base font-medium text-[#14171A] dark:text-[#F1F5F9] hover:bg-[#F1F3F6] dark:hover:bg-[#2D3540] cursor-pointer"
              aria-label="Decrease people"
            >
              −
            </button>
            <span className="text-sm font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F1F5F9]">
              {splitCount} {splitCount === 1 ? 'person' : 'people'}
            </span>
            <button
              type="button"
              onClick={() => setPeople((prev) => Math.min(30, prev + 1))}
              className="h-8 w-8 rounded-lg bg-white dark:bg-[#232932] border border-[#E2E5EA] dark:border-[#313944] text-base font-medium text-[#14171A] dark:text-[#F1F5F9] hover:bg-[#F1F3F6] dark:hover:bg-[#2D3540] cursor-pointer"
              aria-label="Increase people"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-6 border-t lg:border-t-0 lg:border-l border-[#ECEEF2] dark:border-[#232830] pt-6 lg:pt-0 lg:pl-7">
        <div>
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Total Per Person
          </p>
          <p className="text-4xl sm:text-5xl font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F8FAFC] mt-1">
            {formatCurrency(totalPerPerson)}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#ECEEF2] dark:border-[#232830]">
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Tip / Person</p>
            <p className="text-sm sm:text-base font-mono font-medium tabular-nums text-[#D94E1F] dark:text-[#F07144] mt-0.5">
              {formatCurrency(tipPerPerson)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Tip</p>
            <p className="text-sm sm:text-base font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F1F5F9] mt-0.5">
              {formatCurrency(tipAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Grand Total</p>
            <p className="text-sm sm:text-base font-mono font-medium tabular-nums text-[#14171A] dark:text-[#F1F5F9] mt-0.5">
              {formatCurrency(grandTotal)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
