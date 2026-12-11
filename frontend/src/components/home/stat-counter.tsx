interface StatCounterProps {
  value: number;
  suffix?: string | null;
  /** BCP 47 locale for digit grouping, e.g. "en-GB". */
  intlLocale: string;
  className?: string;
}

/**
 * A homepage stat: the final number, rendered on the server as plain text, so it is right in every browser,
 * with or without JavaScript, for search engines and screen readers alike. (It used to count up with CSS
 * counters on a scroll timeline; iOS Safari drew those as 0, so the number is now simply shown.)
 */
export function StatCounter({ value, suffix, intlLocale, className }: StatCounterProps) {
  return (
    <span className={className}>
      {/* Numbers read left to right ("78+") and use the Latin UI font, also on Urdu pages. */}
      <span dir="ltr" className="inline-block font-sans tabular-nums">
        {new Intl.NumberFormat(intlLocale).format(value)}
        {suffix}
      </span>
    </span>
  );
}
