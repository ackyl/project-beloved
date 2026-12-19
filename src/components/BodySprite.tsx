import { useEffect, useRef } from "react";
import { bodySprite } from "../rendering/pixels";
import type { TraitId } from "../game/data/traits";

/** A transformed body drawn with the world's own pixel art, for cards and the board. */
export function BodySprite({ trait, scale = 3, dim = false }: { trait: TraitId; scale?: number; dim?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = 42,
    h = 22;
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, w, h);
    c.imageSmoothingEnabled = false;
    bodySprite(c, w / 2, h - 1, { trait, pose: "upright", attempt: 0, grounded: true, anchored: trait === "magnet" }, 0, true);
    if (dim) {
      // Locked shelf slots show only a silhouette.
      c.globalCompositeOperation = "source-in";
      c.fillStyle = "#8b8274";
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "source-over";
    }
  }, [trait, dim]);
  return <canvas ref={ref} className="body-sprite" width={w * 2} height={h * 2} style={{ width: w * scale, height: h * scale }} aria-hidden="true" />;
}
