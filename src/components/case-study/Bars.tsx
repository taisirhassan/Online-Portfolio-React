interface BarsProps {
  /** What the numbers count, read out before them and shown above the bars */
  caption: string;
  rows: { label: string; value: number; highlight?: boolean }[];
}

/** Horizontal bars from zero, with every value written out, so the chart is its own table */
const Bars = ({ caption, rows }: BarsProps) => {
  const largest = Math.max(...rows.map((r) => r.value));
  return (
    <figure className="@container rounded-2xl bg-raised p-5 sm:p-6">
      <figcaption className="mb-4 text-[0.95rem] text-soft">{caption}</figcaption>
      <ul className="flex flex-col gap-3">
        {rows.map(({ label, value, highlight }) => (
          <li
            key={label}
            className="grid items-center gap-x-4 gap-y-1 @lg:grid-cols-[minmax(0,14rem)_1fr]"
          >
            <span>{label}</span>
            <span className="flex items-center gap-2.5">
              {/* The number keeps its room at the end of the longest bar */}
              <span
                aria-hidden="true"
                className={`h-5 min-w-0.5 rounded-r ${highlight ? 'bg-mark' : 'bg-ink'}`}
                style={{ width: `calc((100% - 5rem) * ${value / largest})` }}
              />
              <span className="tabular-nums">{value.toLocaleString('en-US')}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
};

export default Bars;
