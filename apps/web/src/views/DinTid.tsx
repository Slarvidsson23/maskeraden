/**
 * Din tid (Perspektiv och vampyrålder, 12 dec): när rollen förvandlades, eller att minnet av det saknas, skilt från
 * hennes liv i Vinterhamn och från hur hovet behandlar henne. Klan, åldersklass och ställning står i egna fält.
 */
import {
  AGE_TIER_LABEL,
  AGE_TIER_MEANING,
  CLANS,
  COURT_STANDING_LABEL,
  PREMADE,
  type AgeTier,
  type CourtStanding,
} from "@maskeraden/rules-engine";

/** Den färdiga rollpersonens tid, känd på begreppet eller på namnet. En egen rollperson har ingen. */
export function timeFor(clan: string | null, concept: string | null | undefined, name?: string) {
  return (
    PREMADE.find(
      (p) =>
        p.clan === clan &&
        (p.concept === concept || (name !== undefined && Object.values(p.name).includes(name))),
    )?.time ?? null
  );
}

export function TimeCard(props: {
  clan: string | null;
  concept?: string | null;
  name?: string;
  ageTier?: AgeTier;
  standing?: CourtStanding;
}) {
  const own = timeFor(props.clan, props.concept, props.name);
  const tier = props.ageTier ?? "fledgling";
  const clanName = (props.clan && CLANS[props.clan as keyof typeof CLANS]?.name) || props.clan || "Okänd";
  return (
    <section className="mk-card mk-col" style={{ gap: 8, marginTop: 12 }} aria-labelledby="dintid-h">
      <h2 id="dintid-h" className="t-title" style={{ fontSize: 20, margin: 0 }}>
        Din tid
      </h2>
      <dl className="dossier-facts t-prose-small">
        <div>
          <dt className="t-ui-caption muted">Klan</dt>
          <dd>{clanName}</dd>
        </div>
        <div>
          <dt className="t-ui-caption muted">Förvandlingen</dt>
          <dd>{own?.embraced ?? "Du minns inte natten det hände. Det gör de flesta inte."}</dd>
        </div>
        <div>
          <dt className="t-ui-caption muted">I Vinterhamn</dt>
          <dd>{own?.city ?? "Det du minns av staden från förut är ditt eget."}</dd>
        </div>
        <div>
          <dt className="t-ui-caption muted">Hovet räknar dig som</dt>
          <dd>
            {AGE_TIER_LABEL[tier]}. <span className="muted">{AGE_TIER_MEANING[tier]}</span>
          </dd>
        </div>
        <div>
          <dt className="t-ui-caption muted">Ställning i hovet</dt>
          <dd>{COURT_STANDING_LABEL[props.standing ?? "newcomer"]}</dd>
        </div>
      </dl>
    </section>
  );
}
