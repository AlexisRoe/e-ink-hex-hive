import { Checkbox } from "e-ink-ui-lib";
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
        <Checkbox
          key={type}
          checked={value[type]}
          onChange={(isOn) => onChange({ ...value, [type]: isOn })}
        >
          {TILE_NAMES[type]}
        </Checkbox>
      ))}
    </fieldset>
  );
}
