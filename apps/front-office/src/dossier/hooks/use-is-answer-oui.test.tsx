// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { afterEach, describe, expect, it } from "vitest";

import { OUI_NON, type OuiNon } from "../domain/oui-non";
import { useIsAnswerOui } from "./use-is-answer-oui";

afterEach(cleanup);

/** Le formulaire d'un volet réduit à sa question et à un autre champ. */
interface FormData {
  answer: OuiNon | undefined;
  autreChamp: string;
}

const FIELD = {
  ANSWER: "answer",
  AUTRE_CHAMP: "autreChamp",
} as const satisfies Record<string, keyof FormData>;

interface Result {
  form: UseFormReturn<FormData>;
  isAnswerOui: boolean;
}

function renderIsAnswerOui(): { current: Result } {
  const { result } = renderHook(() => {
    const form = useForm<FormData>({ defaultValues: { answer: undefined, autreChamp: "" } });
    return { form, isAnswerOui: useIsAnswerOui(form.control, (values) => values.answer) };
  });
  return result;
}

describe("useIsAnswerOui", () => {
  it("est faux sans réponse, vrai après un « oui », faux après un « non »", () => {
    const result = renderIsAnswerOui();
    const { form } = result.current;
    expect(result.current.isAnswerOui).toBe(false);

    act(() => form.setValue(FIELD.ANSWER, OUI_NON.OUI));
    expect(result.current.isAnswerOui).toBe(true);

    act(() => form.setValue(FIELD.ANSWER, OUI_NON.NON));
    expect(result.current.isAnswerOui).toBe(false);
  });

  it("ne re-rend pas qui le lit tant que le « oui » ne change pas", () => {
    const result = renderIsAnswerOui();
    // `renderHook` remplace `result.current` à chaque rendu : le même objet, c'est aucun rendu.
    const firstRender = result.current;
    const { form } = firstRender;

    act(() => form.setValue(FIELD.AUTRE_CHAMP, "Un autre champ rempli."));
    act(() => form.setValue(FIELD.ANSWER, OUI_NON.NON));

    expect(result.current).toBe(firstRender);
  });
});
