// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { VOLET_ID, type VoletId } from "../domain/volet-id";
import { useVoletHeadingFocus } from "./use-volet-heading-focus";

afterEach(cleanup);

interface VoletHeadingProps {
  voletId: VoletId;
  shouldFocusOnArrival?: boolean;
}

function VoletHeading({ voletId, shouldFocusOnArrival }: VoletHeadingProps) {
  const headingRef = useVoletHeadingFocus(voletId, shouldFocusOnArrival);
  return (
    <h2 ref={headingRef} tabIndex={-1}>
      {voletId}
    </h2>
  );
}

describe("useVoletHeadingFocus", () => {
  it("laisse le focus où il est au premier affichage", () => {
    render(<VoletHeading voletId={VOLET_ID.INFORMATIONS} />);

    expect(document.activeElement).toBe(document.body);
  });

  it("le donne au titre à l'arrivée sur un dossier qu'on vient de créer", () => {
    render(<VoletHeading voletId={VOLET_ID.INFORMATIONS} shouldFocusOnArrival />);

    expect(document.activeElement).toBe(screen.getByRole("heading"));
  });

  it("le donne au titre à chaque changement de volet", () => {
    const { rerender } = render(<VoletHeading voletId={VOLET_ID.INFORMATIONS} />);

    rerender(<VoletHeading voletId={VOLET_ID.PROJET} />);

    expect(document.activeElement).toBe(screen.getByRole("heading"));
  });
});
