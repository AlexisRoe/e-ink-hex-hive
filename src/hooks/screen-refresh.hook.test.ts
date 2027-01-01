import { act, renderHook } from "@testing-library/react";
import { REFRESH_FRAME_MS } from "@/config/app.config";
import { useScreenRefresh } from "./screen-refresh.hook";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const nextFrame = () => act(() => void vi.advanceTimersByTime(REFRESH_FRAME_MS));

it("flashes black, then white, then clears", () => {
  const { result } = renderHook(() => useScreenRefresh(0, 0));
  expect(result.current.frame).toBeNull();
  act(() => result.current.refresh());
  expect(result.current.frame).toBe("black");
  nextFrame();
  expect(result.current.frame).toBe("white");
  nextFrame();
  expect(result.current.frame).toBeNull();
});

it("refreshes automatically every few turns, but not on start or undo", () => {
  const { result, rerender } = renderHook(({ turns }) => useScreenRefresh(turns, 5), {
    initialProps: { turns: 10 },
  });
  expect(result.current.frame).toBeNull();
  rerender({ turns: 5 });
  expect(result.current.frame).toBeNull();
  rerender({ turns: 6 });
  expect(result.current.frame).toBeNull();
  rerender({ turns: 10 });
  expect(result.current.frame).toBe("black");
});

it("never refreshes by itself when switched off", () => {
  const { result, rerender } = renderHook(({ turns }) => useScreenRefresh(turns, 0), {
    initialProps: { turns: 4 },
  });
  rerender({ turns: 5 });
  expect(result.current.frame).toBeNull();
});
