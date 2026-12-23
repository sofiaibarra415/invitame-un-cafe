/**
 * The whole page is the cup: this is the coffee, filling the screen from the
 * bottom up. `level` goes from 0 (empty) to 1 (full).
 */
export function Pour({ level }: { level: number }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="absolute inset-0 bg-strawberry transition-transform duration-700 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
        style={{ transform: `translateY(${(1 - level) * 100}%)` }}
      >
        {/* Two identical halves, so moving by one of them loops with no jump. */}
        <svg
          viewBox="0 0 2400 40"
          preserveAspectRatio="none"
          className="absolute bottom-[calc(100%-1px)] left-0 h-7 w-[200%] animate-wave fill-strawberry"
        >
          <path d="M0 40V20Q150 0 300 20T600 20T900 20T1200 20T1500 20T1800 20T2100 20T2400 20V40Z" />
        </svg>
        {/* Keeps the bottom covered while the level overshoots and settles. */}
        <div className="absolute inset-x-0 top-full h-40 bg-strawberry" />
      </div>
    </div>
  );
}
