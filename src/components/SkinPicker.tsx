import { setSkin, SKINS } from "../rendering/skins";
import { Portrait } from "./Portrait";
import { useSkin } from "./useSkin";

/** All four looks side by side. Picking one changes it on the spot. */
export function SkinPicker() {
  const worn = useSkin();
  return (
    <div className="skins" role="group" aria-label="Skin">
      {SKINS.map((s) => (
        <button key={s.id} type="button" aria-pressed={s === worn} onClick={() => setSkin(s.id)}>
          <span className="skin-art" style={{ background: s.swatch[0] }}>
            <Portrait skin={s} size={44} />
            <i style={{ background: s.swatch[1] }} />
            <i style={{ background: s.swatch[2] }} />
          </span>
          {s.name}
        </button>
      ))}
    </div>
  );
}
