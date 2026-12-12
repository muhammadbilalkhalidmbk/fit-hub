import { clsx } from 'clsx';
import { ChartColumn, Table as TableIcon } from 'lucide-react';
import { useState } from 'react';
import { formatCompact, formatMonth, formatPKR } from '../../lib/format';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Table, TBody, Td, Th } from '../ui/Table';

/** Series in fixed categorical order (validated palette slots 1 & 2). */
const SERIES = [
  { key: 'orders', label: 'Shop orders', color: 'var(--color-series-1)' },
  { key: 'memberships', label: 'Memberships', color: 'var(--color-series-2)' },
];
const TICK_COUNT = 4;

/** Rounds the axis maximum up to a clean step (1, 2, 2.5 or 5 × 10ⁿ). */
function niceScale(maxValue) {
  if (maxValue <= 0) return { max: 4000, step: 1000 };
  const raw = maxValue / TICK_COUNT;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw);
  return { max: step * TICK_COUNT, step };
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-fg-soft">
      {SERIES.map((series) => (
        <li key={series.key} className="flex items-center gap-2">
          <span className="size-3 rounded-[3px]" style={{ background: series.color }} aria-hidden="true" />
          {series.label}
        </li>
      ))}
    </ul>
  );
}

/** `edge` keeps the first/last column's tooltip inside the chart. */
function Tooltip({ point, edge }) {
  const total = SERIES.reduce((sum, s) => sum + point[s.key], 0);
  const placement = { start: 'left-0', end: 'right-0', center: 'left-1/2 -translate-x-1/2' }[edge];
  return (
    <div
      className={clsx(
        'pointer-events-none absolute bottom-full z-10 mb-2 w-60 rounded-lg border border-line bg-surface p-3 text-left shadow-lg',
        placement,
      )}
    >
      <p className="mb-2 text-xs font-medium text-muted">{formatMonth(point.month)}</p>
      <ul className="space-y-1.5">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-2 text-sm whitespace-nowrap">
            <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: series.color }} aria-hidden="true" />
            <span className="font-semibold text-fg">{formatPKR(point[series.key])}</span>
            <span className="text-xs text-muted">{series.label}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t border-line pt-2 text-sm">
        <span className="font-semibold text-fg">{formatPKR(total)}</span> <span className="text-xs text-muted">total</span>
      </p>
    </div>
  );
}

function StackedColumns({ data }) {
  const [active, setActive] = useState(null);
  const totals = data.map((point) => SERIES.reduce((sum, s) => sum + point[s.key], 0));
  const { max, step } = niceScale(Math.max(...totals));
  const ticks = Array.from({ length: TICK_COUNT + 1 }, (_, i) => i * step);

  return (
    <div className="flex gap-3 pt-3">
      {/* Y axis */}
      <div className="relative h-56 w-10 shrink-0 text-right text-xs text-muted tabular-nums" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(tick / max) * 100}%` }}>
            {tick === 0 ? '0' : formatCompact(tick)}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div className="relative h-56">
          {/* Gridlines (hairline) and baseline */}
          {ticks.map((tick) => (
            <div
              key={tick}
              className={clsx('absolute inset-x-0 border-t', tick === 0 ? 'border-line-strong' : 'border-line')}
              style={{ bottom: `${(tick / max) * 100}%` }}
              aria-hidden="true"
            />
          ))}

          <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
            {data.map((point, index) => {
              const visible = SERIES.filter((s) => point[s.key] > 0);
              const label = `${formatMonth(point.month)}: ${SERIES.map((s) => `${s.label} ${formatPKR(point[s.key])}`).join(', ')}`;
              return (
                <button
                  key={point.month}
                  type="button"
                  aria-label={label}
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  className={clsx(
                    'relative flex h-full cursor-default flex-col items-center justify-end rounded-t-md transition-colors focus-visible:outline-2',
                    active === index && 'bg-surface-3',
                  )}
                >
                  {active === index && (
                    <Tooltip point={point} edge={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'center'} />
                  )}
                  {/* Top segment first; 2px surface gap between segments */}
                  <div className="flex w-full max-w-6 origin-bottom animate-[grow-up_0.8s_ease-out_backwards] flex-col gap-0.5" style={{ width: '45%' }}>
                    {[...visible].reverse().map((series, i) => (
                      <div
                        key={series.key}
                        className={clsx(i === 0 && 'rounded-t-sm')}
                        style={{ height: `${(point[series.key] / max) * 224}px`, background: series.color }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* X axis */}
        <div className="mt-2 grid text-center text-xs text-muted" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }} aria-hidden="true">
          {data.map((point) => (
            <span key={point.month}>{formatMonth(point.month)}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function RevenueTable({ data }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Month</Th>
          {SERIES.map((s) => (
            <Th key={s.key} align="right">
              {s.label}
            </Th>
          ))}
          <Th align="right">Total</Th>
        </tr>
      </thead>
      <TBody>
        {data.map((point) => (
          <tr key={point.month}>
            <Td>{formatMonth(point.month)}</Td>
            {SERIES.map((s) => (
              <Td key={s.key} align="right">
                {formatPKR(point[s.key])}
              </Td>
            ))}
            <Td align="right" className="font-semibold text-fg">
              {formatPKR(SERIES.reduce((sum, s) => sum + point[s.key], 0))}
            </Td>
          </tr>
        ))}
      </TBody>
    </Table>
  );
}

/** Monthly revenue for the last six months, split by source. */
export function RevenueChart({ data }) {
  const [showTable, setShowTable] = useState(false);

  return (
    <Card
      title="Revenue, last 6 months"
      description="Shop orders (excluding cancelled) and approved memberships"
      actions={
        <Button
          variant="secondary"
          size="sm"
          icon={showTable ? ChartColumn : TableIcon}
          onClick={() => setShowTable((value) => !value)}
          aria-pressed={showTable}
        >
          {showTable ? 'Show chart' : 'Show table'}
        </Button>
      }
      padded={!showTable}
    >
      {showTable ? (
        <RevenueTable data={data} />
      ) : (
        <div className="space-y-5">
          <Legend />
          <StackedColumns data={data} />
        </div>
      )}
    </Card>
  );
}
