// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useRemovalDialog } from "./use-removal-dialog";

afterEach(cleanup);

describe("useRemovalDialog", () => {
  it("ouvre la fenêtre sur la suppression demandée", () => {
    const { result } = renderHook(() => useRemovalDialog<string>());

    act(() => result.current.requestRemoval("bac"));

    expect(result.current.removal).toBe("bac");
    expect(result.current.isRemovalOpen).toBe(true);
  });

  it("garde la suppression une fois la fenêtre refermée, et place le focus à sa disparition", () => {
    const { result } = renderHook(() => useRemovalDialog<string>());
    const focus = vi.fn();
    act(() => result.current.requestRemoval("bac"));

    act(() => result.current.closeRemoval(focus));
    expect(result.current.isRemovalOpen).toBe(false);
    expect(result.current.removal).toBe("bac");
    expect(focus).not.toHaveBeenCalled();

    act(() => result.current.restoreFocusAfterRemoval());
    expect(focus).toHaveBeenCalledOnce();
  });

  it("ne place le focus qu'une fois par fermeture", () => {
    const { result } = renderHook(() => useRemovalDialog<string>());
    const focus = vi.fn();
    act(() => result.current.requestRemoval("bac"));
    act(() => result.current.closeRemoval(focus));

    act(() => result.current.restoreFocusAfterRemoval());
    act(() => result.current.restoreFocusAfterRemoval());

    expect(focus).toHaveBeenCalledOnce();
  });
});
