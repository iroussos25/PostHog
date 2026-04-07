import "dotenv/config";
import { PostHog } from "posthog-node";
import { FhirBundle, FhirObservation, BridgeEvent } from "./types";

// ── Config ──────────────────────────────────────────────────────
const FHIR_BASE = process.env.FHIR_BASE_URL ?? "https://hapi.fhir.org/baseR4";
const PH_KEY = process.env.POSTHOG_API_KEY ?? "";
const PH_HOST = process.env.POSTHOG_HOST ?? "https://us.i.posthog.com";
const DRY_RUN = process.argv.includes("--dry-run") || !PH_KEY;
const COUNT = 20;

// ── FHIR Fetch ──────────────────────────────────────────────────
async function fetchObservations(): Promise<FhirObservation[]> {
  const url = `${FHIR_BASE}/Observation?_count=${COUNT}&_sort=-_lastUpdated&category=vital-signs`;
  console.log(`⟵  Fetching from ${url}\n`);
  const res = await fetch(url, { headers: { Accept: "application/fhir+json" } });
  if (!res.ok) throw new Error(`FHIR server returned ${res.status}`);
  const bundle: FhirBundle = await res.json();
  return bundle.entry?.map((e) => e.resource) ?? [];
}

// ── Transform ───────────────────────────────────────────────────
function toPostHogEvent(obs: FhirObservation): BridgeEvent | null {
  const code = obs.code?.coding?.[0];
  if (!code?.display) return null;

  const patientId = obs.subject?.reference?.replace("Patient/", "") ?? "unknown";
  const ts = obs.effectiveDateTime ?? obs.issued;

  let value: string | number | undefined;
  let unit: string | undefined;

  if (obs.valueQuantity?.value !== undefined) {
    value = obs.valueQuantity.value;
    unit = obs.valueQuantity.unit;
  } else if (obs.valueCodeableConcept?.text) {
    value = obs.valueCodeableConcept.text;
  } else if (obs.valueString) {
    value = obs.valueString;
  }

  return {
    distinctId: `patient:${patientId}`,
    event: "fhir_observation",
    properties: {
      fhir_resource_id: obs.id,
      observation_code: code.code,
      observation_display: code.display,
      observation_system: code.system,
      observation_status: obs.status,
      observation_value: value,
      observation_unit: unit,
      category: obs.category?.[0]?.coding?.[0]?.display ?? "unknown",
    },
    timestamp: ts ? new Date(ts) : undefined,
  };
}

// ── Send ────────────────────────────────────────────────────────
async function run() {
  console.log("╔══════════════════════════════════════════╗");
  console.log("║   PostHog FHIR Event Bridge              ║");
  console.log("╚══════════════════════════════════════════╝\n");

  if (DRY_RUN) console.log("🏃 Dry-run mode (no PostHog key or --dry-run flag)\n");

  const observations = await fetchObservations();
  console.log(`   Received ${observations.length} Observation resources\n`);

  const events = observations.map(toPostHogEvent).filter((e): e is BridgeEvent => e !== null);

  const posthog = DRY_RUN ? null : new PostHog(PH_KEY, { host: PH_HOST });

  for (const evt of events) {
    if (posthog) {
      posthog.capture({
        distinctId: evt.distinctId,
        event: evt.event,
        properties: evt.properties,
        timestamp: evt.timestamp,
      });
    }
    const val = evt.properties.observation_value;
    const unit = evt.properties.observation_unit ?? "";
    console.log(
      `   ✓  ${evt.properties.observation_display} → ${val} ${unit}`.trimEnd() +
        `  (${evt.distinctId})`
    );
  }

  if (posthog) {
    await posthog.shutdown();
    console.log(`\n⟶  Flushed ${events.length} events to PostHog`);
  } else {
    console.log(`\n⟶  ${events.length} events transformed (dry-run, not sent)`);
  }
}

run().catch((err) => {
  console.error("Bridge failed:", err);
  process.exit(1);
});
