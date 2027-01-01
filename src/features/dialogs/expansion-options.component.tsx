import { EXPANSION_TYPES, TILE_NAMES } from "@/engine/hive.constants";
import type { Expansions } from "@/engine/hive.types";

/** Props of {@link ExpansionOptions}. */
interface ExpansionOptionsProps {
  /** Chosen tiles. */
  value: Expansions;
  /** Called with the new choice. */
  onChange: (value: Expansions) => void;
}

/** One checkbox per optional tile. */
export function ExpansionOptions({ value, onChange }: ExpansionOptionsProps) {
  return (
    <fieldset className="stacked">
      <legend>Optional insects, one of each per player</legend>
      {EXPANSION_TYPES.map((type) => (
        <label key={type}>
          <input
            type="checkbox"
            checked={value[type]}
            onChange={(event) => onChange({ ...value, [type]: event.target.checked })}
          />{" "}
          {TILE_NAMES[type]}
        </label>
      ))}
      <p>Changes apply from the next game. A running game keeps its tiles.</p>
    </fieldset>
  );
}
