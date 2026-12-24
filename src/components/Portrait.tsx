import { useEffect, useRef } from "react";
import { REST } from "../rendering/rig";
import type { Skin } from "../rendering/skins";

const BOX = 64,
  TEST = 4;
type Frame = { x: number; y: number; size: number };
const frames = new Map<string, Frame>();

function pose(c: CanvasRenderingContext2D, skin: Skin) {
  skin.player(c, REST, { face: "open", t: 0, stance: "ground", sprout: 0.1, rebuilt: false });
}
/** Squares up on the head, or on the whole hero when it is wider than it is tall. */
function measure(skin: Skin): Frame {
  const known = frames.get(skin.id);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = BOX * TEST;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.setTransform(TEST, 0, 0, TEST, (BOX / 2) * TEST, (BOX - 8) * TEST);
  pose(c, skin);
  const { data } = c.getImageData(0, 0, canvas.width, canvas.height);
  let x0 = BOX * TEST, y0 = x0, x1 = 0, y1 = 0;
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++)
      // Solid paint only: glows would push the edges out.
      if (data[(y * canvas.width + x) * 4 + 3] > 200) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  const w = (x1 - x0) / TEST,
    h = (y1 - y0) / TEST,
    size = Math.max(w, Math.min(h, w * 1.15)) + 1.6,
    frame = { x: (x0 + x1) / 2 / TEST - BOX / 2, y: y0 / TEST - (BOX - 8) - 0.8 + (h < size ? (h + 1.6 - size) / 2 : 0), size };
  frames.set(skin.id, frame);
  return frame;
}

/** The hero as this skin draws it, small. */
export function Portrait({ skin, size, className }: { skin: Skin; size: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null),
    pixels = size * 3;
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const f = measure(skin),
      scale = pixels / f.size;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, pixels, pixels);
    c.setTransform(scale, 0, 0, scale, (f.size / 2 - f.x) * scale, -f.y * scale);
    pose(c, skin);
  }, [skin, pixels]);
  return <canvas ref={ref} className={`portrait ${className ?? ""}`} width={pixels} height={pixels} style={{ width: size, height: size }} aria-hidden="true" />;
}
