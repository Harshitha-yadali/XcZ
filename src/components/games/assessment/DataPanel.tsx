import { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { Bars, Doughnut, Legend, Lines, type Series } from './charts';
import { COMPANIES, COSTS, DEPARTMENTS, EMPLOYEES, FORECAST, FORECAST_YEARS, RETURNS, REVENUE, SHARES, TABS, YEARS, type TabId } from './numericalData';
import { Modal } from './shell';

/** One colour per company, the same on every chart. */
const COMPANY_COLOUR: Record<string, string> = {
  Asterra: '#257de0',
  Bluefen: '#f47230',
  Corvane: '#00b894',
  Gravora: '#f2a600',
  Ivoryn: '#6a4ce2',
  'All others': '#94a3b8',
};
const seriesFor = (names: readonly string[]): Series[] => names.map((name) => ({ name, colour: COMPANY_COLOUR[name] }));
const listColours = (names: readonly string[]): Series[] => names.map((name, i) => ({ name, colour: Object.values(COMPANY_COLOUR)[i] }));

interface TableProps {
  corner: string;
  columns: readonly string[];
  rows: [string, number[]][];
  unit?: string;
  total?: boolean;
}

function Table({ corner, columns, rows, unit = '', total }: TableProps) {
  return (
    <table className="w-full border-separate border-spacing-0 text-right text-base tabular-nums text-slate-800">
      <thead>
        <tr>
          <th className="sticky left-0 top-0 z-20 bg-blue-100 px-3 py-2.5 text-left font-semibold text-slate-900">{corner}</th>
          {columns.map((c) => (
            <th key={c} className="sticky top-0 z-10 bg-blue-100 px-3 py-2.5 font-semibold text-slate-900">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, values]) => (
          <tr key={name}>
            <th className="sticky left-0 z-10 border-b border-slate-200 bg-white px-3 py-2.5 text-left font-medium text-slate-900">{name}</th>
            {values.map((v, i) => (
              <td key={i} className={`border-b border-slate-200 bg-white px-3 py-2.5 ${total && i === values.length - 1 ? 'font-semibold' : ''}`}>
                {v.toLocaleString('en-IN')}
                {unit}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const entries = <T,>(o: Record<string, T>) => Object.entries(o) as [string, T][];

/** The chart (or nothing) and the table behind each tab. */
function TabChart({ tab, onPick }: { tab: TabId; onPick: (t: string) => void }) {
  if (tab === 'shares') {
    const names = Object.keys(SHARES.FY2025);
    return (
      <>
        <div className="grid grid-cols-2 justify-items-center gap-2">
          {(['FY2024', 'FY2025'] as const).map((y) => (
            <Doughnut key={y} title={y} slices={seriesFor(names).map((s) => ({ ...s, value: SHARES[y][s.name] }))} onPick={onPick} />
          ))}
        </div>
        <Legend series={seriesFor(names)} />
      </>
    );
  }
  if (tab === 'employees') {
    return (
      <>
        <Bars label="Stacked bars of employees by company and department" groups={Object.keys(EMPLOYEES)} series={listColours(DEPARTMENTS)} values={Object.values(EMPLOYEES)} stacked max={4000} step={1000} yLabel="Employees" xLabel="Company" unit="employees" onPick={onPick} />
        <Legend series={listColours(DEPARTMENTS)} />
      </>
    );
  }
  if (tab === 'returns') {
    return (
      <>
        <Lines label="Line chart of equity return by year" points={[...YEARS]} series={seriesFor(Object.keys(RETURNS))} values={Object.values(RETURNS)} min={-10} max={25} step={5} yLabel="Return (% a year)" xLabel="Fiscal year" unit="%" onPick={onPick} />
        <Legend series={seriesFor(Object.keys(RETURNS))} />
      </>
    );
  }
  return (
    <>
      <Bars label="Bars of forecast revenue by company" groups={Object.keys(FORECAST)} series={listColours(FORECAST_YEARS)} values={Object.values(FORECAST)} max={1500} step={300} yLabel="Revenue (₹ crore)" xLabel="Company" unit="₹ crore" onPick={onPick} />
      <Legend series={listColours(FORECAST_YEARS)} />
    </>
  );
}

function TabTable({ tab }: { tab: TabId }) {
  switch (tab) {
    case 'revenue':
      return <Table corner="Company" columns={YEARS} rows={COMPANIES.map((c) => [c, REVENUE[c]])} />;
    case 'costs':
      return <Table corner="Company" columns={YEARS} rows={COMPANIES.map((c) => [c, COSTS[c]])} />;
    case 'shares':
      return <Table corner="Company" columns={Object.keys(SHARES)} unit="%" rows={Object.keys(SHARES.FY2025).map((c) => [c, [SHARES.FY2024[c], SHARES.FY2025[c]]])} />;
    case 'employees':
      return <Table corner="Company" columns={[...DEPARTMENTS, 'Total']} total rows={entries(EMPLOYEES).map(([c, v]) => [c, [...v, v.reduce((a, b) => a + b, 0)]])} />;
    case 'returns':
      return <Table corner="Company" columns={YEARS} unit="%" rows={entries(RETURNS)} />;
    case 'forecast':
      return <Table corner="Company" columns={FORECAST_YEARS} rows={entries(FORECAST)} />;
  }
}

function ChartWithReadout({ tab }: { tab: TabId }) {
  const [picked, setPicked] = useState('');
  return (
    <>
      <TabChart tab={tab} onPick={setPicked} />
      <p className="sticky left-0 mt-2 max-w-[calc(100vw-4.5rem)] min-h-[1.5rem] text-center text-sm font-semibold text-slate-900" aria-live="polite">
        {picked || <span className="font-normal text-slate-600">Tap or point at the chart to read a value</span>}
      </p>
    </>
  );
}

export function DataPanel() {
  const [tab, setTab] = useState<TabId>('revenue');
  const [large, setLarge] = useState(false);
  const { title } = TABS.find((t) => t.id === tab) ?? TABS[0];
  const tableOnly = tab === 'revenue' || tab === 'costs';

  return (
    <section aria-label="Data" className="min-w-0">
      <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-hide" role="tablist" aria-label="Data tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === tab}
            onClick={(e) => {
              setTab(t.id);
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
            }}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${t.id === tab ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={title} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {!tableOnly && (
            <button type="button" onClick={() => setLarge(true)} aria-label="Enlarge chart" className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold text-blue-700 hover:bg-blue-50 sm:px-3">
              <Maximize2 className="h-4 w-4" /> <span className="hidden sm:inline">Enlarge</span>
            </button>
          )}
        </div>
        {tableOnly ? (
          <div className="isolate max-h-[22rem] overflow-auto rounded-lg border border-slate-200" tabIndex={0} role="region" aria-label={`${title}. Scroll for more.`}>
            <TabTable tab={tab} />
          </div>
        ) : (
          <>
            <div className="mx-auto max-w-xl">
              <ChartWithReadout key={tab} tab={tab} />
            </div>
            <details className="mt-2">
              <summary className="flex min-h-touch cursor-pointer items-center text-sm font-semibold text-blue-700">Show exact numbers</summary>
              <div className="isolate overflow-x-auto rounded-lg border border-slate-200">
                <TabTable tab={tab} />
              </div>
            </details>
          </>
        )}
      </div>
      {large && (
        <Modal title={title} wide onClose={() => setLarge(false)}>
          {/* On a phone the big chart is wider than the screen and scrolls sideways. */}
          <div className="overflow-x-auto">
            <div className="mx-auto min-w-[34rem]" style={{ maxWidth: 'max(34rem, calc((100dvh - 230px) * 1.3))' }}>
              <ChartWithReadout tab={tab} />
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
