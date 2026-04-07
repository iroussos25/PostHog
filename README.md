# PostHog FHIR Event Bridge

PostHog tracks product events. Clinical systems generate thousands of them — medication administrations, vital sign alerts, lab flags — and none of them are observable. This bridge changes that.

This tool reads **HL7 FHIR R4 Observation** resources from a live FHIR test server and forwards them to **PostHog** as structured analytics events, making clinical data visible in the same dashboards teams already use.

## What it does

```
HAPI FHIR R4 Server ──→ Transform ──→ PostHog Event Stream
  (Observations)        (TypeScript)     (posthog-node SDK)
```

1. **Fetches** the 20 most recent vital-sign Observations from [HAPI FHIR](https://hapi.fhir.org/baseR4)
2. **Transforms** each resource into a PostHog event with clinical properties:
   - `observation_code` / `observation_display` (LOINC-coded)
   - `observation_value` + `observation_unit`
   - `observation_status`, `category`
   - Patient ID as `distinctId`
   - `effectiveDateTime` preserved as the event timestamp
3. **Sends** via `posthog-node` capture API (or prints in dry-run mode)

## Why this matters

EHRs and clinical systems speak FHIR. Product analytics platforms speak events. The gap between them means:

- No one tracks *how often* a critical vital is out of range across a population
- Alert fatigue is invisible — you can't dashboard what you can't observe
- Clinical workflows generate rich signals that never reach product teams

This bridge is a proof-of-concept for closing that gap.

## Quick start

```bash
git clone https://github.com/YOUR_USERNAME/posthog-fhir-bridge.git
cd posthog-fhir-bridge
npm install
```

### Dry run (no PostHog key needed)

```bash
npm run dry-run
```

### With PostHog

```bash
cp .env.example .env
# Edit .env with your PostHog project API key
npm run bridge
```

## Example output


**Terminal - events sent to PostHog:**
<img width="1920" height="1080" alt="FHIR bridge" src="https://github.com/user-attachments/assets/6e4ad6a9-69ce-4569-884c-86a6e2315189" />

**Events landing in PostHog dashboard:**
<img width="1920" height="1080" alt="fhir bridge1" src="https://github.com/user-attachments/assets/7775a29d-4759-4949-8c36-2432f6f48d20" />


**Expanded event properties (LOINC-coded clinical data):**
<img width="1920" height="1080" alt="fhir bridge values" src="https://github.com/user-attachments/assets/0d2dcaa0-589b-4093-b70b-cffde5dd0194" />

```
╔══════════════════════════════════════════╗
║   PostHog FHIR Event Bridge              ║
╚══════════════════════════════════════════╝

🏃 Dry-run mode (no PostHog key or --dry-run flag)

⟵  Fetching from https://hapi.fhir.org/baseR4/Observation?_count=20&_sort=-_lastUpdated&category=vital-signs

   Received 20 Observation resources

   ✓  Heart rate → 80 /min  (patient:12345)
   ✓  Blood pressure systolic → 120 mmHg  (patient:12345)
   ✓  Body temperature → 37.2 Cel  (patient:67890)
   ...

⟶  20 events transformed (dry-run, not sent)
```

## PostHog event schema

Each observation becomes a `fhir_observation` event:

| Property              | Example                          |
|-----------------------|----------------------------------|
| `observation_code`    | `8867-4`                         |
| `observation_display` | `Heart rate`                     |
| `observation_value`   | `80`                             |
| `observation_unit`    | `/min`                           |
| `observation_status`  | `final`                          |
| `category`            | `Vital Signs`                    |
| `fhir_resource_id`    | `obs-12345`                      |

## Stack

- **TypeScript** + **Node.js**
- **posthog-node** SDK
- **HAPI FHIR R4** public test server
- No frameworks. ~90 lines of source.

## License

MIT
