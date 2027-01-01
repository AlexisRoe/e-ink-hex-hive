import { Tabs as UiTabs } from "e-ink-ui-lib";
import type { ReactNode } from "react";

/** One tab with its content. */
export interface Tab {
  /** Unique within the tab row. */
  id: string;
  /** Text on the tab. */
  title: string;
  /** Content shown while the tab is selected. */
  content: ReactNode;
}

/** Props of {@link Tabs}. */
interface TabsProps {
  /** Accessible name of the tab row. */
  label: string;
  /** The tabs in display order; the first is selected at the start. */
  tabs: readonly Tab[];
}

/** Tab row with one visible panel, always as high as the largest one. */
export function Tabs({ label, tabs }: TabsProps) {
  return (
    <UiTabs keepMounted label={label}>
      {tabs.map(({ id, title }) => (
        <UiTabs.Item key={id} id={id}>
          {title}
        </UiTabs.Item>
      ))}
      {tabs.map(({ id, content }) => (
        <UiTabs.Content key={id} id={id}>
          {content}
        </UiTabs.Content>
      ))}
    </UiTabs>
  );
}
