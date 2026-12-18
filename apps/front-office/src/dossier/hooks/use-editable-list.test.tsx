// @vitest-environment jsdom
import { zodResolver } from "@hookform/resolvers/zod";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { useForm, type FieldErrors, type UseFormReturn } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { KEY, type KeyPress } from "@etape/ui/lib/keys";
import { formatOptionId } from "@etape/ui/lib/option-id";

import { OUI_NON } from "../domain/oui-non";
import { requireFilled } from "../domain/require-filled";
import { VOLET_FORM_OPTIONS } from "../volet-form-options";
import { useEditableList, type UseEditableListResult } from "./use-editable-list";

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

/** Un bouton dans la page, pour suivre le focus. */
function appendButton(): HTMLButtonElement {
  const button = document.createElement("button");
  document.body.append(button);
  return button;
}

const NOMBRE_MAX_CONTACTS = 3;

const FIELD = {
  ANSWER: "answer",
  AUTRE_CHAMP: "autreChamp",
  CURRENT_CONTACT: "currentContact",
  NOM: "currentContact.nom",
  VILLE: "currentContact.ville",
  IS_CURRENT_CONTACT_OPEN: "isCurrentContactOpen",
  CURRENT_CONTACT_ID: "currentContactId",
  CONTACTS: "contacts",
} as const;

const CURRENT_CONTACT_FIELDS = [FIELD.NOM, FIELD.VILLE] as const;

const REQUIRED_MESSAGES = {
  [FIELD.AUTRE_CHAMP]: "Veuillez remplir l’autre champ.",
  [FIELD.NOM]: "Veuillez indiquer le nom.",
  [FIELD.VILLE]: "Veuillez indiquer la ville.",
};

const currentContactSchema = z.object({ nom: z.string(), ville: z.string() });
const contactSchema = currentContactSchema.extend({ id: z.string() });

/** Le formulaire d'un volet réduit à une question, une liste de contacts et un autre champ exigé. */
const schema = z
  .object({
    answer: z.enum(OUI_NON).optional(),
    autreChamp: z.string(),
    currentContact: currentContactSchema,
    isCurrentContactOpen: z.boolean(),
    currentContactId: z.string().nullable(),
    contacts: z.array(contactSchema),
  })
  .superRefine((data, ctx) => {
    requireFilled(ctx, data, [FIELD.AUTRE_CHAMP], REQUIRED_MESSAGES);
    if (data.isCurrentContactOpen)
      requireFilled(ctx, data, CURRENT_CONTACT_FIELDS, REQUIRED_MESSAGES);
  });

type FormData = z.infer<typeof schema>;
type CurrentContact = z.infer<typeof currentContactSchema>;
type Contact = z.infer<typeof contactSchema>;

const EMPTY_CURRENT_CONTACT: CurrentContact = { nom: "", ville: "" };

interface Result extends UseEditableListResult<Contact> {
  form: UseFormReturn<FormData>;
  errors: FieldErrors<FormData>;
}

/** Le formulaire et sa liste, reliés comme le fait un volet ; `hasQuestion` : la liste s'ouvre par un « oui ». */
function useContacts(hasQuestion = false): Result {
  const form = useForm<FormData>({
    ...VOLET_FORM_OPTIONS,
    resolver: zodResolver(schema),
    defaultValues: {
      answer: undefined,
      autreChamp: "",
      currentContact: { ...EMPTY_CURRENT_CONTACT },
      isCurrentContactOpen: false,
      currentContactId: null,
      contacts: [],
    },
  });
  const contacts = useEditableList<FormData, Contact, CurrentContact>(form, {
    readItems: (values) => values.contacts,
    readCurrent: (values) => values.currentContact,
    readCurrentItemId: (values) => values.currentContactId,
    readIsCurrentOpen: (values) => values.isCurrentContactOpen,
    setItems: (items) => form.setValue(FIELD.CONTACTS, items),
    setCurrent: (current, contactId) => {
      form.setValue(FIELD.CURRENT_CONTACT_ID, contactId);
      form.setValue(FIELD.CURRENT_CONTACT, current);
    },
    setIsCurrentOpen: (isOpen) => form.setValue(FIELD.IS_CURRENT_CONTACT_OPEN, isOpen),
    currentFields: CURRENT_CONTACT_FIELDS,
    firstField: FIELD.NOM,
    findRequiredFields: () => CURRENT_CONTACT_FIELDS,
    createEmptyCurrent: () => ({ ...EMPTY_CURRENT_CONTACT }),
    createCurrent: ({ nom, ville }) => ({ nom, ville }),
    // Sans nom, la saisie ne suffit pas à créer un contact.
    createItem: (id, { nom, ville }) =>
      nom.trim() === "" ? undefined : { id, nom: nom.trim(), ville: ville.trim() },
    isCurrentFilled: ({ nom, ville }) => nom.trim() !== "" && ville.trim() !== "",
    canAdd: (contactCount) => contactCount < NOMBRE_MAX_CONTACTS,
    announcements: {
      formatAdded: (index) => `Contact ${index + 1} enregistré.`,
      formatEdited: (index) => `Contact ${index + 1} modifié.`,
      formatCancelled: (index) => `Saisie du contact ${index + 1} annulée.`,
      formatEditCancelled: (index) => `Modification du contact ${index + 1} annulée.`,
      formatRemoved: (index) => `Contact ${index + 1} supprimé.`,
      editBlocked: "Validez ou annulez le contact en cours avant de modifier celui-ci.",
    },
    question: hasQuestion
      ? {
          field: FIELD.ANSWER,
          readAnswer: (values) => values.answer,
          setAnswer: (answer, options) => form.setValue(FIELD.ANSWER, answer, options),
          isCurrentStarted: ({ nom, ville }) => nom.trim() !== "" || ville.trim() !== "",
          canCancelCurrent: (contactCount) => contactCount > 0,
          formatAllRemoved: (contactCount) => `Contacts supprimés : ${contactCount}.`,
        }
      : undefined,
  });
  // Lues au rendu, comme le fait un volet : react-hook-form ne tient à jour que ce qui est lu.
  return { form, errors: form.formState.errors, ...contacts };
}

function renderContacts(values: Partial<FormData> = {}, hasQuestion = false): { current: Result } {
  const { result } = renderHook(() => useContacts(hasQuestion));
  act(() => {
    const { form } = result.current;
    form.reset({ ...form.getValues(), ...values });
  });
  return result;
}

const LEA: CurrentContact = { nom: "Léa Martin", ville: "Tours" };

/** Une saisie ouverte et remplie, prête à valider. */
const OPEN_LEA: Partial<FormData> = { currentContact: LEA, isCurrentContactOpen: true };

function createContacts(count: number): Contact[] {
  return Array.from({ length: count }, (_, index) => ({
    id: String(index),
    nom: `Contact ${index + 1}`,
    ville: "Orléans",
  }));
}

/** La carte de saisie et le bouton d'ajout, comme la vue d'un volet les reçoit du hook. */
function ContactFieldsView({ form, current, list }: Result) {
  const { addButtonRef } = list;
  return (
    <>
      {current.isOpen && (
        <>
          <input aria-label="Nom" {...form.register(FIELD.NOM)} />
          <input aria-label="Ville" {...form.register(FIELD.VILLE)} />
          <button type="button" onClick={() => void current.validate()}>
            Valider
          </button>
        </>
      )}
      <button type="button" ref={addButtonRef} onClick={list.add}>
        Ajouter
      </button>
    </>
  );
}

/** Branchés sur le formulaire : pour suivre le focus dans les champs. */
function ContactFields() {
  return <ContactFieldsView {...useContacts()} />;
}

describe("useEditableList, focus dans les champs", () => {
  it("place le focus dans le premier champ de la carte qui s'ouvre", async () => {
    render(<ContactFields />);

    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));

    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Nom")));
  });

  it("mène au premier champ à remplir quand on valide une saisie incomplète", async () => {
    render(<ContactFields />);
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: LEA.nom } });

    fireEvent.click(screen.getByRole("button", { name: "Valider" }));

    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Ville")));
  });

  it("rend le focus au bouton d'ajout quand la saisie validée se referme", async () => {
    render(<ContactFields />);
    const addButton = screen.getByRole("button", { name: "Ajouter" });
    fireEvent.click(addButton);
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: LEA.nom } });
    fireEvent.change(screen.getByLabelText("Ville"), { target: { value: LEA.ville } });

    fireEvent.click(screen.getByRole("button", { name: "Valider" }));

    await waitFor(() => expect(document.activeElement).toBe(addButton));
    expect(screen.queryByLabelText("Nom")).toBeNull();
  });
});

describe("useEditableList", () => {
  it("ouvre la carte de saisie d'un élément de plus, et la fait ressortir jusqu'à ce que le focus la quitte", () => {
    const result = renderContacts();
    expect(result.current.current.isOpen).toBe(false);

    act(() => result.current.list.add());

    expect(result.current.current.isOpen).toBe(true);
    expect(result.current.current.isFilled).toBe(false);
    expect(result.current.current.isHighlighted).toBe(true);
    expect(result.current.current.index).toBe(0);

    act(() => result.current.current.removeHighlight());
    expect(result.current.current.isHighlighted).toBe(false);
  });

  it("montre ce qui manque quand on valide une saisie incomplète, sans rien ajouter", async () => {
    const result = renderContacts({ isCurrentContactOpen: true });

    await act(() => result.current.current.validate());

    const { errors } = result.current;
    expect(errors.currentContact?.nom?.message).toBe(REQUIRED_MESSAGES[FIELD.NOM]);
    expect(errors.currentContact?.ville?.message).toBe(REQUIRED_MESSAGES[FIELD.VILLE]);
    // Les autres champs du volet, vides eux aussi, ne sont pas signalés par ce bouton.
    expect(errors.autreChamp).toBeUndefined();
    expect(result.current.list.items).toEqual([]);
    expect(result.current.current.isOpen).toBe(true);
  });

  it("valide la saisie : l'élément rejoint la liste, la carte se referme et la saisie se vide", async () => {
    const result = renderContacts(OPEN_LEA);
    expect(result.current.current.isFilled).toBe(true);

    await act(() => result.current.current.validate());

    expect(result.current.list.items).toHaveLength(1);
    expect(result.current.list.items[0]).toMatchObject(LEA);
    expect(result.current.current.isOpen).toBe(false);
    expect(result.current.announcement).toBe("Contact 1 enregistré.");
    expect(result.current.form.getValues(FIELD.CURRENT_CONTACT)).toEqual(EMPTY_CURRENT_CONTACT);
  });

  it("valide la saisie par Entrée dans un champ, sans laisser envoyer le volet ni couper une composition", async () => {
    const result = renderContacts(OPEN_LEA);
    const preventDefault = vi.fn();
    const pressKey = (key: string, isComposing = false): KeyPress => ({
      key,
      nativeEvent: { isComposing },
      preventDefault,
    });

    act(() => result.current.current.validateOnEnter(pressKey("a")));
    act(() => result.current.current.validateOnEnter(pressKey(KEY.ENTER, true)));
    expect(preventDefault).not.toHaveBeenCalled();
    expect(result.current.list.items).toEqual([]);

    await act(async () => result.current.current.validateOnEnter(pressKey(KEY.ENTER)));
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(result.current.list.items).toHaveLength(1);
    expect(result.current.list.items[0]).toMatchObject(LEA);
    expect(result.current.current.isOpen).toBe(false);
  });

  it("montre ce qui manque quand Entrée valide une saisie incomplète, sans rien ajouter", async () => {
    const result = renderContacts({ isCurrentContactOpen: true });

    await act(async () =>
      result.current.current.validateOnEnter({
        key: KEY.ENTER,
        nativeEvent: { isComposing: false },
        preventDefault: () => undefined,
      }),
    );

    expect(result.current.errors.currentContact?.nom?.message).toBe(REQUIRED_MESSAGES[FIELD.NOM]);
    expect(result.current.list.items).toEqual([]);
    expect(result.current.current.isOpen).toBe(true);
  });

  it("n'ajoute rien tant que la saisie ne suffit pas à créer l'élément", async () => {
    const result = renderContacts({
      currentContact: { nom: " ", ville: "Tours" },
      isCurrentContactOpen: false,
    });

    await act(() => result.current.current.validate());

    expect(result.current.list.items).toEqual([]);
  });

  it("annule la saisie d'un élément de plus : carte refermée, saisie et erreurs effacées, sans toucher aux éléments validés", async () => {
    const contacts = createContacts(1);
    const result = renderContacts({
      contacts,
      currentContact: { nom: LEA.nom, ville: "" },
      isCurrentContactOpen: true,
    });
    const addButton = appendButton();
    act(() => {
      result.current.list.addButtonRef.current = addButton;
    });
    await act(() => result.current.current.validate());
    expect(result.current.errors.currentContact?.ville).toBeDefined();

    act(() => result.current.current.cancel());

    expect(result.current.current.isOpen).toBe(false);
    expect(result.current.errors.currentContact).toBeUndefined();
    expect(result.current.form.getValues(FIELD.CURRENT_CONTACT)).toEqual(EMPTY_CURRENT_CONTACT);
    expect(result.current.list.items).toEqual(contacts);
    expect(result.current.announcement).toBe("Saisie du contact 2 annulée.");
    expect(document.activeElement).toBe(addButton);
  });

  it("rouvre un élément validé en saisie, prérempli, à son rang", () => {
    const contacts = createContacts(2);
    const result = renderContacts({ contacts });

    act(() => result.current.list.edit(contacts[1]));

    expect(result.current.current.isOpen).toBe(true);
    expect(result.current.current.itemId).toBe(contacts[1].id);
    expect(result.current.current.index).toBe(1);
    // Une modification ne ressort pas : sa carte prend la place de l'élément.
    expect(result.current.current.isHighlighted).toBe(false);
    expect(result.current.form.getValues(FIELD.CURRENT_CONTACT)).toEqual({
      nom: "Contact 2",
      ville: "Orléans",
    });
  });

  it("valide une modification : l'élément est mis à jour à sa place, sans en ajouter, et son bouton « Modifier » reprend le focus", async () => {
    const contacts = createContacts(2);
    const result = renderContacts({ contacts });
    const editButton = appendButton();
    act(() => result.current.list.registerEditButton(contacts[0].id)(editButton));
    act(() => result.current.list.edit(contacts[0]));
    act(() => result.current.form.setValue(FIELD.VILLE, "Blois"));

    await act(() => result.current.current.validate());

    expect(result.current.list.items).toEqual([{ ...contacts[0], ville: "Blois" }, contacts[1]]);
    expect(result.current.current.itemId).toBeNull();
    expect(result.current.announcement).toBe("Contact 1 modifié.");
    expect(document.activeElement).toBe(editButton);
  });

  it("annule une modification : l'élément reste tel qu'il était, et son bouton « Modifier » reprend le focus", () => {
    const contacts = createContacts(2);
    const result = renderContacts({ contacts });
    const editButton = appendButton();
    act(() => result.current.list.registerEditButton(contacts[1].id)(editButton));
    act(() => result.current.list.edit(contacts[1]));
    act(() => result.current.form.setValue(FIELD.VILLE, "Blois"));

    act(() => result.current.current.cancel());

    expect(result.current.list.items).toEqual(contacts);
    expect(result.current.current.isOpen).toBe(false);
    expect(result.current.announcement).toBe("Modification du contact 2 annulée.");
    expect(document.activeElement).toBe(editButton);
  });

  it("ne rouvre pas un élément tant qu'une autre saisie est ouverte, et dit quoi faire d'abord", () => {
    const contacts = createContacts(1);
    const result = renderContacts({ contacts, ...OPEN_LEA });

    act(() => result.current.list.edit(contacts[0]));

    expect(result.current.current.itemId).toBeNull();
    expect(result.current.list.blockedItemId).toBe(contacts[0].id);
    expect(result.current.announcement).toBe(
      "Validez ou annulez le contact en cours avant de modifier celui-ci.",
    );
    // La saisie en cours n'a pas bougé.
    expect(result.current.form.getValues(FIELD.CURRENT_CONTACT)).toEqual(LEA);

    act(() => result.current.current.cancel());
    expect(result.current.list.blockedItemId).toBeNull();
  });

  it("demande confirmation avant de supprimer un élément, et ne touche à rien si on abandonne", () => {
    const contacts = createContacts(2);
    const result = renderContacts({ contacts });
    const removeButton = appendButton();
    act(() => result.current.removalDialog.registerRemoveButton(contacts[1].id)(removeButton));

    act(() => result.current.removalDialog.requestRemoval(contacts[1]));
    expect(result.current.removalDialog.isRemovalOpen).toBe(true);
    expect(result.current.removalDialog.removal).toEqual({
      items: [{ item: contacts[1], index: 1 }],
      isAnswerNon: false,
      isCurrentRemoved: false,
    });

    act(() => result.current.removalDialog.cancelRemoval());
    act(() => result.current.removalDialog.restoreFocusAfterRemoval());
    expect(result.current.removalDialog.isRemovalOpen).toBe(false);
    expect(result.current.list.items).toEqual(contacts);
    expect(document.activeElement).toBe(removeButton);
  });

  it("supprime l'élément confirmé, un seul, l'annonce par son rang et ne touche pas à la saisie en cours", () => {
    const contacts = createContacts(3);
    const result = renderContacts({ contacts, ...OPEN_LEA });
    act(() => result.current.removalDialog.requestRemoval(contacts[1]));

    act(() => result.current.removalDialog.confirmRemoval());

    expect(result.current.list.items).toEqual([contacts[0], contacts[2]]);
    expect(result.current.removalDialog.isRemovalOpen).toBe(false);
    expect(result.current.announcement).toBe("Contact 2 supprimé.");
    expect(result.current.current.isOpen).toBe(true);
    expect(result.current.form.getValues(FIELD.CURRENT_CONTACT)).toEqual(LEA);
  });

  it("donne le focus à l'élément qui prend la place du supprimé, sinon au bouton d'ajout", () => {
    const contacts = createContacts(3);
    const result = renderContacts({ contacts });
    const editLast = appendButton();
    const addButton = appendButton();
    act(() => {
      result.current.list.registerEditButton(contacts[2].id)(editLast);
      result.current.list.addButtonRef.current = addButton;
    });

    act(() => result.current.removalDialog.requestRemoval(contacts[1]));
    act(() => result.current.removalDialog.confirmRemoval());
    act(() => result.current.removalDialog.restoreFocusAfterRemoval());
    expect(document.activeElement).toBe(editLast);

    act(() => result.current.removalDialog.requestRemoval(contacts[2]));
    act(() => result.current.removalDialog.confirmRemoval());
    act(() => result.current.removalDialog.restoreFocusAfterRemoval());
    expect(document.activeElement).toBe(addButton);
  });

  it("n'ouvre plus de saisie quand le nombre maximal d'éléments est atteint", () => {
    const result = renderContacts({ contacts: createContacts(NOMBRE_MAX_CONTACTS) });
    expect(result.current.list.canAdd).toBe(false);

    act(() => result.current.list.add());

    expect(result.current.current.isOpen).toBe(false);
  });

  it("n'ajoute pas une saisie restée ouverte quand le maximum est déjà atteint", async () => {
    const result = renderContacts({
      contacts: createContacts(NOMBRE_MAX_CONTACTS),
      ...OPEN_LEA,
    });

    await act(() => result.current.current.validate());

    expect(result.current.list.items).toHaveLength(NOMBRE_MAX_CONTACTS);
  });
});

describe("useEditableList, sans question", () => {
  it("affiche toujours la liste, et laisse annuler la première saisie", () => {
    const result = renderContacts({ isCurrentContactOpen: true });

    expect(result.current.isAnswerOui).toBe(true);
    expect(result.current.current.canCancel).toBe(true);
  });

  it("laisse la liste vide, carte fermée, quand le dernier élément est supprimé", () => {
    const [contact] = createContacts(1);
    const result = renderContacts({ contacts: [contact] });
    act(() => result.current.removalDialog.requestRemoval(contact));

    act(() => result.current.removalDialog.confirmRemoval());

    expect(result.current.list.items).toEqual([]);
    expect(result.current.current.isOpen).toBe(false);
  });

  it("ignore un « non » : aucune question n'ouvre la liste", () => {
    const contacts = createContacts(1);
    const result = renderContacts({ contacts });

    act(() => result.current.changeAnswer(OUI_NON.NON));

    expect(result.current.removalDialog.isRemovalOpen).toBe(false);
    expect(result.current.list.items).toEqual(contacts);
  });
});

describe("useEditableList, ouverte par une question", () => {
  /** « Oui » répondu, carte de saisie ouverte comme à l'ouverture d'un volet. */
  function renderAnswered(values: Partial<FormData> = {}): { current: Result } {
    return renderContacts({ answer: OUI_NON.OUI, isCurrentContactOpen: true, ...values }, true);
  }

  /** Le formulaire reçoit la réponse, puis le hook en est prévenu, comme le fait `FormRadioGroup`. */
  function answer(result: { current: Result }, value: NonNullable<FormData["answer"]>): void {
    act(() => {
      result.current.form.setValue(FIELD.ANSWER, value);
      result.current.changeAnswer(value);
    });
  }

  it("n'affiche la liste qu'après un « oui »", () => {
    const result = renderContacts({}, true);
    expect(result.current.isAnswerOui).toBe(false);

    answer(result, OUI_NON.OUI);

    expect(result.current.isAnswerOui).toBe(true);
  });

  it("ne laisse pas annuler la première saisie, mais les suivantes oui", () => {
    expect(renderAnswered().current.current.canCancel).toBe(false);
    expect(renderAnswered({ contacts: createContacts(1) }).current.current.canCancel).toBe(true);
  });

  it("rouvre la saisie du premier élément quand le dernier est supprimé", () => {
    const [contact] = createContacts(1);
    const result = renderAnswered({ contacts: [contact], isCurrentContactOpen: false });
    act(() => result.current.removalDialog.requestRemoval(contact));

    act(() => result.current.removalDialog.confirmRemoval());

    expect(result.current.list.items).toEqual([]);
    expect(result.current.current.isOpen).toBe(true);
    expect(result.current.current.index).toBe(0);
    expect(result.current.current.canCancel).toBe(false);
  });

  it("fait confirmer un « non » qui emporterait des éléments validés : la réponse reste « oui », et la question reprend le focus si on abandonne", () => {
    const contacts = createContacts(2);
    const result = renderAnswered({ contacts, isCurrentContactOpen: false });
    const setFocus = vi.spyOn(result.current.form, "setFocus");

    answer(result, OUI_NON.NON);

    expect(result.current.form.getValues(FIELD.ANSWER)).toBe(OUI_NON.OUI);
    expect(result.current.removalDialog.isRemovalOpen).toBe(true);
    expect(result.current.removalDialog.removal).toEqual({
      items: [
        { item: contacts[0], index: 0 },
        { item: contacts[1], index: 1 },
      ],
      isAnswerNon: true,
      isCurrentRemoved: false,
    });

    act(() => result.current.removalDialog.cancelRemoval());
    act(() => result.current.removalDialog.restoreFocusAfterRemoval());
    expect(result.current.removalDialog.isRemovalOpen).toBe(false);
    expect(result.current.form.getValues(FIELD.ANSWER)).toBe(OUI_NON.OUI);
    expect(result.current.list.items).toEqual(contacts);
    expect(setFocus).toHaveBeenCalledExactlyOnceWith(FIELD.ANSWER);
  });

  it("prévient qu'un « non » emporte aussi une saisie commencée, mais ni une carte vide ni une modification", () => {
    const [contact] = createContacts(1);
    const started = renderAnswered({ contacts: [contact], currentContact: LEA });
    answer(started, OUI_NON.NON);
    expect(started.current.removalDialog.removal?.isCurrentRemoved).toBe(true);

    const empty = renderAnswered({ contacts: [contact] });
    answer(empty, OUI_NON.NON);
    expect(empty.current.removalDialog.removal?.isCurrentRemoved).toBe(false);

    const editing = renderAnswered({ contacts: [contact], isCurrentContactOpen: false });
    act(() => editing.current.list.edit(contact));
    answer(editing, OUI_NON.NON);
    expect(editing.current.removalDialog.removal?.isCurrentRemoved).toBe(false);
  });

  it("supprime tout quand le « non » est confirmé : réponse « non », saisie vide et rouverte, annonce, focus sur « Non »", () => {
    const contacts = createContacts(2);
    const result = renderAnswered({ contacts, isCurrentContactOpen: false });
    const nonOption = appendButton();
    nonOption.id = formatOptionId(FIELD.ANSWER, OUI_NON.NON);
    act(() => result.current.list.edit(contacts[0]));
    answer(result, OUI_NON.NON);

    act(() => result.current.removalDialog.confirmRemoval());
    act(() => result.current.removalDialog.restoreFocusAfterRemoval());

    expect(result.current.form.getValues()).toMatchObject({
      answer: OUI_NON.NON,
      contacts: [],
      currentContactId: null,
      isCurrentContactOpen: true,
      currentContact: EMPTY_CURRENT_CONTACT,
    });
    expect(result.current.isAnswerOui).toBe(false);
    expect(result.current.removalDialog.isRemovalOpen).toBe(false);
    expect(result.current.announcement).toBe("Contacts supprimés : 2.");
    expect(document.activeElement).toBe(nonOption);
  });

  it("accepte un « non » sans fenêtre quand aucun élément n'est validé : la saisie reste, ses erreurs s'effacent", async () => {
    const result = renderAnswered({ currentContact: { nom: LEA.nom, ville: "" } });
    await act(() => result.current.current.validate());
    expect(result.current.errors.currentContact?.ville).toBeDefined();

    answer(result, OUI_NON.NON);

    expect(result.current.removalDialog.isRemovalOpen).toBe(false);
    expect(result.current.errors.currentContact).toBeUndefined();
    expect(result.current.form.getValues()).toMatchObject({
      answer: OUI_NON.NON,
      currentContact: { nom: LEA.nom },
    });
  });
});
