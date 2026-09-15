/**
 * The link from a simulator to the calculator computing the same quantity statically, already
 * filled in with the simulator's numbers. Every simulator has at least one; the brief makes it
 * part of the phase's definition of done.
 */
export function CalculatorLink({
  href,
  label,
  note,
}: {
  readonly href: string;
  readonly label: string;
  readonly note?: string;
}) {
  return (
    <a
      href={href}
      className="group flex flex-col gap-0.5 rounded-sm border border-line bg-inset px-3 py-2 text-sm text-ink hover:border-signal focus-visible:border-signal"
    >
      <span>
        {label}{' '}
        <span className="text-signal transition-transform group-hover:translate-x-0.5">→</span>
      </span>
      {note !== undefined && <span className="text-xs text-dim">{note}</span>}
    </a>
  );
}
