export type Glyph = "sound" | "mute" | "pause" | "close" | "skin";

const paths: Record<Glyph, string> = {
  sound: "M2 6h3l4-3v10l-4-3H2zM11 5.5c1.3 1.4 1.3 3.6 0 5M13 3c2.6 2.8 2.6 7.2 0 10",
  mute: "M1 6h3l4-3v10l-4-3H1zM11 6l4 4M15 6l-4 4",
  pause: "M5 3v10M11 3v10",
  // A brush with a loaded tip.
  skin: "M14 2L7.4 8.4M9.2 10.2L14 2M7.4 8.4a2.6 2.6 0 0 1 1.8 1.8C8.6 13 5.6 14.4 2 13.6c1.6-.6 1.4-1.6 1.7-2.8.4-1.700 2-2.700 3.700-2.400z",
  close: "M3 3l10 10M13 3L3 13",
};

export function Icon({ name, size = 18 }: { name: Glyph; size?: number }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 16 16"
      width={size}
      height={size}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "pause" ? 2.6 : 1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
