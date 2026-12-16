/**
 * Falling streaks of light. Adapted from Magic UI's Meteors (`@magicui/meteors` in the shadcn
 * registry): positions come from the index rather than Math.random, so the server and the browser
 * render the same thing. The `.zt-meteor` styles live with whatever uses them.
 */
export function Meteors({ number = 18 }: { number?: number }) {
  return Array.from({ length: number }, (_, i) => (
    <span
      key={i}
      aria-hidden="true"
      className="zt-meteor"
      style={{
        // Golden-ratio spacing looks scattered without clumping.
        left: `${(((i * 0.618034) % 1) * 140).toFixed(2)}%`,
        top: `${(((i * 0.414214) % 1) * 45 - 5).toFixed(2)}%`,
        animationDelay: `-${((i * 1.7) % 9).toFixed(1)}s`,
        animationDuration: `${(5 + (i % 5) * 1.4).toFixed(1)}s`,
      }}
    />
  ));
}
