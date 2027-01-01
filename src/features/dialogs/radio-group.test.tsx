import { fireEvent, render, screen } from "@testing-library/react";
import { RadioGroup } from "./radio-group.component";

it("names the group, shows the choice and reports typed values", () => {
  const onChange = vi.fn<(value: number) => void>();
  const options = [
    { value: 0, label: "Off" },
    { value: 5, label: "Every 5 turns" },
  ];
  render(<RadioGroup legend="Refresh" options={options} value={0} onChange={onChange} />);
  expect(screen.getByRole("radiogroup", { name: "Refresh" })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "Off" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Every 5 turns" }));
  expect(onChange).toHaveBeenCalledExactlyOnceWith(5);
});
