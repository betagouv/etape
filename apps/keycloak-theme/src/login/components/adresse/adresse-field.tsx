import { formatVoie } from "@etape/api-contract";
import { Button } from "@etape/ui/components/button";
import { InputGroupButton } from "@etape/ui/components/input-group";
import {
  Combobox,
  ComboboxHeader,
  ComboboxList,
  ComboboxOption,
  ComboboxOptionDescription,
} from "@etape/ui/components/combobox";
import { StatusRegion } from "@etape/ui/components/status-region";
import { ExternalLink, FilePenLine, RefreshCw, Search, X } from "lucide-react";

import {
  ADRESSE_SEARCH_STATUS,
  ADRESSE_SUGGESTIONS_ID,
  adresseOptionId,
  type AdresseSearchStatus,
} from "../../hooks/use-adresse-search";
import { ADRESSE_SEARCH_INPUT_ID, type UseAdresseFieldResult } from "../../hooks/use-adresse-field";
import type { I18n } from "../../i18n";
import { Alert, MESSAGE_TYPE } from "../alert";
import { Field, FieldError, fieldHintId, TextInput } from "../form";
import { ADRESSE_ATTRIBUTE } from "./adresse";
import { ManualAdresseLoader } from "./manual-adresse-loader";
import { type RegionCode, REGIONS, TRANSITIONS_PRO_CONTACTS_URL } from "./region";

const SINGLE_RESULT = 1;

/** Props d'`AdresseField`. */
export interface AdresseFieldProps {
  field: UseAdresseFieldResult;
  serverError: string | undefined;
  shouldFocusOnMount: boolean;
  /** Page d'inscription à recharger si la saisie manuelle ne se charge pas. */
  reloadUrl: string;
  i18n: I18n;
}

/** Adresse de résidence : recherche dans la Base Adresse Nationale, ou saisie manuelle en repli. */
export function AdresseField(props: AdresseFieldProps) {
  const { field, serverError, shouldFocusOnMount, reloadUrl, i18n } = props;
  const { adresse, region, isManual, isHorsRegion, search, manual, switchToManual } = field;

  return (
    <div className="flex flex-col gap-4">
      {isManual ? (
        <ManualAdresseLoader reloadUrl={reloadUrl} i18n={i18n}>
          {(ManualAdresseForm) => <ManualAdresseForm manual={manual} i18n={i18n} />}
        </ManualAdresseLoader>
      ) : (
        <AdresseSearch
          field={field}
          serverError={serverError}
          shouldFocusOnMount={shouldFocusOnMount}
          i18n={i18n}
        />
      )}

      {!isManual && search.status === ADRESSE_SEARCH_STATUS.EMPTY && (
        <Alert
          type={MESSAGE_TYPE.WARNING}
          summary={i18n.msgStr("etapeAdresseEmptyTitle")}
          isLive={false}
        >
          <p className="text-foreground">{i18n.msg("etapeAdresseEmptyHint")}</p>
          <div className="flex flex-wrap items-center gap-2">
            <ManualButton onClick={switchToManual} i18n={i18n} />
          </div>
        </Alert>
      )}

      {!isManual && search.status === ADRESSE_SEARCH_STATUS.UNAVAILABLE && (
        <Alert
          type={MESSAGE_TYPE.WARNING}
          summary={i18n.msgStr("etapeAdresseUnavailableTitle")}
          isLive={false}
        >
          <p className="text-foreground">{i18n.msg("etapeAdresseUnavailableHint")}</p>
          <div className="flex flex-wrap items-center gap-2">
            <ManualButton onClick={switchToManual} i18n={i18n} />
            <Button type="button" variant="ghost" size="sm" onClick={field.retrySearch}>
              <RefreshCw aria-hidden />
              {i18n.msg("etapeAdresseRetry")}
            </Button>
          </div>
        </Alert>
      )}

      {isHorsRegion && <HorsRegionAlert region={region} i18n={i18n} />}
      <StatusRegion message={isHorsRegion ? i18n.msgStr("etapeAdresseHorsRegionTitle") : ""} />

      <HiddenAdresseAttribute name={ADRESSE_ATTRIBUTE.NUMERO_VOIE} value={adresse?.numeroVoie} />
      <HiddenAdresseAttribute name={ADRESSE_ATTRIBUTE.VOIE} value={adresse?.voie} />
      <HiddenAdresseAttribute
        name={ADRESSE_ATTRIBUTE.COMPLEMENT_ADRESSE}
        value={adresse?.complement}
      />
      <HiddenAdresseAttribute name={ADRESSE_ATTRIBUTE.CODE_POSTAL} value={adresse?.codePostal} />
      <HiddenAdresseAttribute name={ADRESSE_ATTRIBUTE.COMMUNE} value={adresse?.commune} />
      <HiddenAdresseAttribute
        name={ADRESSE_ATTRIBUTE.ARRONDISSEMENT}
        value={adresse?.arrondissement}
      />
      <HiddenAdresseAttribute name={ADRESSE_ATTRIBUTE.CODE_COMMUNE} value={adresse?.codeCommune} />
      <HiddenAdresseAttribute name={ADRESSE_ATTRIBUTE.REGION} value={region} />
    </div>
  );
}

interface HiddenAdresseAttributeProps {
  name: string;
  value: string | null | undefined;
}

function HiddenAdresseAttribute(props: HiddenAdresseAttributeProps) {
  return <input type="hidden" name={props.name} value={props.value ?? ""} />;
}

interface ManualButtonProps {
  onClick: () => void;
  i18n: I18n;
}

function ManualButton(props: ManualButtonProps) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={props.onClick}>
      <FilePenLine aria-hidden />
      {props.i18n.msg("etapeAdresseManual")}
    </Button>
  );
}

interface HorsRegionAlertProps {
  region: RegionCode | undefined;
  i18n: I18n;
}

function HorsRegionAlert(props: HorsRegionAlertProps) {
  const { region, i18n } = props;
  const details = region === undefined ? undefined : REGIONS[region];

  return (
    <Alert
      type={MESSAGE_TYPE.ERROR}
      summary={i18n.msgStr("etapeAdresseHorsRegionTitle")}
      isLive={false}
    >
      <p className="text-foreground">
        {details === undefined
          ? i18n.msg("etapeAdresseHorsRegionUnknownHint")
          : i18n.msg("etapeAdresseHorsRegionHint", details.nom)}
      </p>
      <Button variant="outline" size="sm" className="self-start" asChild>
        <a
          href={details?.transitionsProUrl ?? TRANSITIONS_PRO_CONTACTS_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {details === undefined
            ? i18n.msg("etapeAdresseHorsRegionUnknownLink")
            : i18n.msg("etapeAdresseHorsRegionLink", details.nom)}
          <span className="sr-only"> {i18n.msg("etapeNewWindow")}</span>
          <ExternalLink aria-hidden />
        </a>
      </Button>
    </Alert>
  );
}

type AdresseSearchProps = Omit<AdresseFieldProps, "reloadUrl">;

function AdresseSearch(props: AdresseSearchProps) {
  const { field, serverError, shouldFocusOnMount, i18n } = props;
  const { search } = field;
  const { msg, msgStr } = i18n;

  const activeOption =
    search.isOpen && search.activeIndex >= 0 ? adresseOptionId(search.activeIndex) : undefined;

  return (
    <Field
      id={ADRESSE_SEARCH_INPUT_ID}
      label={msg("etapeAdresseLabel")}
      required
      hint={msg("etapeAdresseHint")}
      error={
        serverError === undefined ? undefined : (
          <FieldError id="input-error-adresse" message={serverError} />
        )
      }
    >
      <div className="relative">
        <TextInput
          id={ADRESSE_SEARCH_INPUT_ID}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={search.isOpen}
          aria-controls={ADRESSE_SUGGESTIONS_ID}
          aria-activedescendant={activeOption}
          aria-required
          aria-describedby={
            serverError === undefined
              ? fieldHintId(ADRESSE_SEARCH_INPUT_ID)
              : `${fieldHintId(ADRESSE_SEARCH_INPUT_ID)} input-error-adresse`
          }
          autoComplete="off"
          autoFocus={shouldFocusOnMount}
          spellCheck={false}
          icon={Search}
          invalid={serverError !== undefined}
          value={search.text}
          onChange={search.changeText}
          onKeyDown={search.handleKeyDown}
          onFocus={search.handleFocus}
          onBlur={search.handleBlur}
          trailing={
            search.text === "" ? undefined : (
              <InputGroupButton
                variant="outline"
                onClick={field.clearSearch}
                aria-label={msgStr("etapeAdresseClear")}
              >
                <X aria-hidden />
              </InputGroupButton>
            )
          }
        />
        {search.results.length !== 0 && (
          <div className="mt-2">
            <ManualButton onClick={field.switchToManual} i18n={i18n} />
          </div>
        )}
        <Combobox variant="popup" hidden={!search.isOpen} className="absolute z-10 mt-2">
          <ComboboxHeader aria-hidden>{resultsLabel(search.results.length, i18n)}</ComboboxHeader>
          <ComboboxList id={ADRESSE_SUGGESTIONS_ID} aria-label={msgStr("etapeAdresseLabel")}>
            {search.results.map((adresse, index) => (
              <ComboboxOption
                key={`${adresse.libelle}-${adresse.codeCommune}`}
                id={adresseOptionId(index)}
                active={index === search.activeIndex}
                variant="separated"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => search.choose(adresse)}
              >
                <span className="block">{formatVoie(adresse)}</span>
                <ComboboxOptionDescription>
                  {adresse.codePostal} {adresse.commune}
                </ComboboxOptionDescription>
              </ComboboxOption>
            ))}
          </ComboboxList>
        </Combobox>
      </div>
      <SearchAnnouncement status={search.status} count={search.results.length} i18n={i18n} />
    </Field>
  );
}

function resultsLabel(count: number, i18n: I18n): string {
  return count === SINGLE_RESULT
    ? i18n.msgStr("etapeAdresseResultsOne")
    : i18n.msgStr("etapeAdresseResultsMany", String(count));
}

interface SearchAnnouncementProps {
  status: AdresseSearchStatus;
  count: number;
  i18n: I18n;
}

function SearchAnnouncement(props: SearchAnnouncementProps) {
  const { status, count, i18n } = props;

  const ANNOUNCEMENTS: Record<AdresseSearchStatus, string> = {
    [ADRESSE_SEARCH_STATUS.IDLE]: "",
    [ADRESSE_SEARCH_STATUS.SEARCHING]: "",
    [ADRESSE_SEARCH_STATUS.FOUND]: resultsLabel(count, i18n),
    [ADRESSE_SEARCH_STATUS.EMPTY]: i18n.msgStr("etapeAdresseEmptyTitle"),
    [ADRESSE_SEARCH_STATUS.UNAVAILABLE]: i18n.msgStr("etapeAdresseUnavailableTitle"),
  };

  return <StatusRegion message={ANNOUNCEMENTS[status]} />;
}
