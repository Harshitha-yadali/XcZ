/** Small SVG charts for the Numerical Reasoning challenge. `onPick` reports the mark under the pointer or finger. */

export interface Series {
  name: string;
  colour: string;
}

type Pick = (text: string) => void;

const INK = '#334155';
const GRID = '#e2e8f0';
const W = 360;
const H = 270;
const LEFT = 44;
const RIGHT = 8;
const TOP = 26;
const BOTTOM = 40;

const pickProps = (text: string, onPick: Pick) => ({
  onPointerEnter: () => onPick(text),
  onClick: () => onPick(text),
});

const fmt = (v: number) => v.toLocaleString('en-IN');

export function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="sticky left-0 flex max-w-[calc(100vw-4.5rem)] flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-slate-700">
      {series.map((s) => (
        <li key={s.name} className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm" style={{ background: s.colour }} aria-hidden="true" />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

function Axes({ min, max, step, yLabel, xLabel, children, label }: { min: number; max: number; step: number; yLabel: string; xLabel: string; label: string; children: (y: (v: number) => number) => React.ReactNode }) {
  const y = (v: number) => TOP + ((max - v) / (max - min)) * (H - TOP - BOTTOM);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label} fontSize="12" fill={INK}>
      <text x={2} y={12} fontWeight="600">
        {yLabel}
      </text>
      <text x={(LEFT + W - RIGHT) / 2} y={H - 5} textAnchor="middle" fontWeight="600">
        {xLabel}
      </text>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={LEFT} x2={W - RIGHT} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#64748b' : GRID} />
          <text x={LEFT - 6} y={y(t) + 4} textAnchor="end">
            {fmt(t)}
          </text>
        </g>
      ))}
      {children(y)}
    </svg>
  );
}

interface BarsProps {
  label: string;
  groups: string[];
  series: Series[];
  /** values[group][series] */
  values: number[][];
  stacked?: boolean;
  max: number;
  step: number;
  yLabel: string;
  xLabel: string;
  unit: string;
  onPick: Pick;
}

export function Bars({ label, groups, series, values, stacked, max, step, yLabel, xLabel, unit, onPick }: BarsProps) {
  const slot = (W - LEFT - RIGHT) / groups.length;
  const barW = stacked ? 34 : 26;
  return (
    <Axes min={0} max={max} step={step} yLabel={yLabel} xLabel={xLabel} label={label}>
      {(y) =>
        groups.map((g, gi) => {
          const mid = LEFT + slot * (gi + 0.5);
          let below = 0;
          return (
            <g key={g}>
              {values[gi].map((v, si) => {
                const x = stacked ? mid - barW / 2 : mid + (si - series.length / 2) * (barW + 2) + 1;
                const base = stacked ? below : 0;
                below += v;
                return (
                  <g key={series[si].name} {...pickProps(`${g}, ${series[si].name}: ${fmt(v)} ${unit}`, onPick)}>
                    <rect x={x} y={y(base + v)} width={barW} height={Math.max(1, y(base) - y(base + v) - (stacked ? 1.5 : 0))} rx={stacked ? 1 : 3} fill={series[si].colour} />
                    {!stacked && (
                      <text x={x + barW / 2} y={y(v) - 4} textAnchor="middle" fontSize="10.5">
                        {fmt(v)}
                      </text>
                    )}
                  </g>
                );
              })}
              {stacked && (
                <text x={mid} y={y(below) - 5} textAnchor="middle" fontWeight="600">
                  {fmt(below)}
                </text>
              )}
              <text x={mid} y={H - BOTTOM + 15} textAnchor="middle">
                {g}
              </text>
            </g>
          );
        })
      }
    </Axes>
  );
}

interface LinesProps {
  label: string;
  points: string[];
  series: Series[];
  /** values[series][point] */
  values: number[][];
  min: number;
  max: number;
  step: number;
  yLabel: string;
  xLabel: string;
  unit: string;
  onPick: Pick;
}

export function Lines({ label, points, series, values, min, max, step, yLabel, xLabel, unit, onPick }: LinesProps) {
  const gap = (W - LEFT - RIGHT) / points.length;
  const x = (i: number) => LEFT + gap * (i + 0.5);
  return (
    <Axes min={min} max={max} step={step} yLabel={yLabel} xLabel={xLabel} label={label}>
      {(y) => (
        <>
          {points.map((p, i) => (
            <text key={p} x={x(i)} y={H - BOTTOM + 15} textAnchor="middle">
              {p}
            </text>
          ))}
          {series.map((s, si) => (
            <polyline key={s.name} points={values[si].map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={s.colour} strokeWidth="2.5" strokeLinejoin="round" />
          ))}
          {series.map((s, si) =>
            values[si].map((v, i) => (
              <g key={`${s.name}${i}`} {...pickProps(`${s.name}, ${points[i]}: ${v.toFixed(1)}${unit}`, onPick)}>
                <circle cx={x(i)} cy={y(v)} r="12" fill="transparent" />
                <circle cx={x(i)} cy={y(v)} r="4.5" fill={s.colour} stroke="#fff" strokeWidth="1.5" />
              </g>
            )),
          )}
        </>
      )}
    </Axes>
  );
}

export function Doughnut({ title, slices, onPick }: { title: string; slices: (Series & { value: number })[]; onPick: Pick }) {
  const total = slices.reduce((t, s) => t + s.value, 0);
  const R = 70;
  const around = 2 * Math.PI * R;
  let before = 0;
  return (
    <svg viewBox="-4 -4 248 248" className="w-full max-w-[300px]" role="img" aria-label={`Market shares in ${title}`} fontSize="15" fill={INK}>
      <g transform="translate(120 120)">
        {slices.map((s) => {
          const share = s.value / total;
          const turn = (before / total) * 360 - 90;
          const mid = ((before + s.value / 2) / total) * 2 * Math.PI - Math.PI / 2;
          before += s.value;
          return (
            <g key={s.name} {...pickProps(`${title}, ${s.name}: ${s.value}%`, onPick)}>
              <circle r={R} fill="none" stroke={s.colour} strokeWidth="38" strokeDasharray={`${share * around - 2} ${around}`} transform={`rotate(${turn})`} />
              <text x={Math.cos(mid) * 106} y={Math.sin(mid) * 106 + 4} textAnchor="middle" fontWeight="600">
                {s.value}%
              </text>
            </g>
          );
        })}
        <text textAnchor="middle" y="5" fontSize="18" fontWeight="700">
          {title}
        </text>
      </g>
    </svg>
  );
}
