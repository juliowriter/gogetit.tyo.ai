/** CSS-only confetti (transform/opacity), deterministic so it costs nothing to render. */
const COLORS = ["#ffd166", "#1877f2", "#7dd3fc", "#f9a8d4", "#1f9d6b", "#ffffff"];

export function Confetti({ count = 42 }: { count?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const left = (i * 37) % 100;
        const delay = (i % 9) * 0.07;
        const dur = 1.4 + ((i * 13) % 10) / 10;
        const drift = ((i * 29) % 80) - 40;
        return (
          <span
            key={i}
            className="absolute top-[-4%] block h-2.5 w-1.5 animate-confetti rounded-[1px]"
            style={{ left: `${left}%`, background: COLORS[i % COLORS.length], animationDelay: `${delay}s`, animationDuration: `${dur}s`, ["--drift" as string]: `${drift}px` }}
          />
        );
      })}
    </div>
  );
}
