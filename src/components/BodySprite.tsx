import { useEffect, useRef } from "react";
import { useSkin } from "./useSkin";
import type { TraitId } from "../game/data/traits";

const W = 46,
  H = 28;
/** Sharp on dense screens, whatever size the card shows it at. */
const DETAIL = 6;

/** A transformed body drawn with the world's own art, for cards and the board. */
export function BodySprite({ trait, scale = 3, dim = false }: { trait: TraitId; scale?: number; dim?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null),
    skin = useSkin();
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
    c.clearRect(0, 0, W, H);
    skin.body(c, W / 2, H - 1.5, { trait, pose: "upright", attempt: 0, grounded: true, anchored: trait === "magnet" }, 0, true);
    if (dim) {
      // Locked shelf slots show only a silhouette.
      c.globalCompositeOperation = "source-in";
      c.fillStyle = getComputedStyle(c.canvas).color;
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "source-over";
    }
  }, [trait, dim, skin]);
  return <canvas ref={ref} className={`body-sprite${dim ? " dim" : ""}`} width={W * DETAIL} height={H * DETAIL} style={{ width: W * scale, height: H * scale }} aria-hidden="true" />;
}
