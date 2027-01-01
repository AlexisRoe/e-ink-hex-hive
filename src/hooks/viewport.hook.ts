import { useEffect, useState } from "react";
import { RESIZE_DEBOUNCE_MS } from "@/config/app.config";

/** Counter that changes after every (debounced) window resize, so layouts know to re-measure. */
export function useViewport(): number {
  const [layoutKey, setLayoutKey] = useState(0);

  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    /** Counts up once resizing has paused. */
    const onResize = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => setLayoutKey((key) => key + 1), RESIZE_DEBOUNCE_MS);
    };
    window.addEventListener("resize", onResize);

    return () => {
      clearTimeout(debounceTimer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return layoutKey;
}
