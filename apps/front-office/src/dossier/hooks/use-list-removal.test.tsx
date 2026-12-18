// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Identified } from "@/lib/list-by-id";

import { useListRemoval, type ListRemovalActions } from "./use-list-removal";

afterEach(cleanup);

type Actions = ListRemovalActions<Identified>;

const SALON: Identified = { id: "a" };
const FORUM: Identified = { id: "b" };

function renderRemoval(items: readonly Identified[] = [SALON, FORUM]) {
  const focusAfterRemoval = vi.fn();
  const actions = {
    removeItem: vi.fn<Actions["removeItem"]>(() => focusAfterRemoval),
    removeAllItems: vi.fn<Actions["removeAllItems"]>(() => focusAfterRemoval),
    focusAnswer: vi.fn<Actions["focusAnswer"]>(),
  };
  const { result } = renderHook(() => useListRemoval(items, actions));
  return { result, actions, focusAfterRemoval };
}

describe("useListRemoval", () => {
  it("montre l'élément de la corbeille cliquée, avec son rang", () => {
    const { result } = renderRemoval();

    act(() => result.current.requestRemoval(FORUM));

    expect(result.current.isRemovalOpen).toBe(true);
    expect(result.current.removal).toEqual({
      items: [{ item: FORUM, index: 1 }],
      isAnswerNon: false,
      isCurrentRemoved: false,
    });
  });

  it("rend le focus à la corbeille quand la suppression est abandonnée", () => {
    const { result, actions } = renderRemoval();
    const button = document.createElement("button");
    document.body.append(button);
    result.current.registerRemoveButton(SALON.id)(button);
    act(() => result.current.requestRemoval(SALON));

    act(() => result.current.cancelRemoval());
    act(() => result.current.restoreFocusAfterRemoval());

    expect(result.current.isRemovalOpen).toBe(false);
    expect(actions.removeItem).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button);
    button.remove();
  });

  it("supprime l'élément confirmé, puis place le focus que la suppression a prévu, une seule fois", () => {
    const { result, actions, focusAfterRemoval } = renderRemoval();
    act(() => result.current.requestRemoval(FORUM));

    act(() => result.current.confirmRemoval());
    expect(actions.removeItem).toHaveBeenCalledExactlyOnceWith({ item: FORUM, index: 1 });
    expect(focusAfterRemoval).not.toHaveBeenCalled();

    act(() => result.current.restoreFocusAfterRemoval());
    act(() => result.current.restoreFocusAfterRemoval());
    expect(focusAfterRemoval).toHaveBeenCalledOnce();
  });

  it("montre tous les éléments pour un « non », et rend le focus à la question s'il est abandonné", () => {
    const { result, actions } = renderRemoval();

    act(() => result.current.requestAllRemoval(false));
    expect(result.current.removal?.isAnswerNon).toBe(true);
    expect(result.current.removal?.isCurrentRemoved).toBe(false);
    expect(result.current.removal?.items.map(({ index }) => index)).toEqual([0, 1]);

    act(() => result.current.cancelRemoval());
    act(() => result.current.restoreFocusAfterRemoval());
    expect(actions.focusAnswer).toHaveBeenCalledOnce();
    expect(actions.removeAllItems).not.toHaveBeenCalled();
  });

  it("retient qu'un « non » emporte aussi une saisie commencée, pour que la fenêtre le dise", () => {
    const { result } = renderRemoval();

    act(() => result.current.requestAllRemoval(true));

    expect(result.current.removal?.isCurrentRemoved).toBe(true);
  });

  it("supprime tous les éléments quand le « non » est confirmé", () => {
    const { result, actions } = renderRemoval();
    act(() => result.current.requestAllRemoval(false));

    act(() => result.current.confirmRemoval());

    expect(actions.removeAllItems).toHaveBeenCalledExactlyOnceWith(2);
    expect(result.current.isRemovalOpen).toBe(false);
  });

  it("ignore un élément absent de la liste, et une confirmation sans suppression en attente", () => {
    const { result, actions } = renderRemoval([SALON]);

    act(() => result.current.requestRemoval(FORUM));
    act(() => result.current.confirmRemoval());

    expect(result.current.isRemovalOpen).toBe(false);
    expect(actions.removeItem).not.toHaveBeenCalled();
  });
});
