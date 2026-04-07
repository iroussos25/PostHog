// HL7 FHIR R4 Observation type definitions (subset)

export interface FhirCoding {
  system?: string;
  code?: string;
  display?: string;
}

export interface FhirCodeableConcept {
  coding?: FhirCoding[];
  text?: string;
}

export interface FhirQuantity {
  value?: number;
  unit?: string;
  system?: string;
  code?: string;
}

export interface FhirReference {
  reference?: string;
  display?: string;
}

export interface FhirObservation {
  resourceType: "Observation";
  id?: string;
  status: string;
  category?: FhirCodeableConcept[];
  code: FhirCodeableConcept;
  subject?: FhirReference;
  effectiveDateTime?: string;
  issued?: string;
  valueQuantity?: FhirQuantity;
  valueCodeableConcept?: FhirCodeableConcept;
  valueString?: string;
}

export interface FhirBundle {
  resourceType: "Bundle";
  total?: number;
  entry?: { resource: FhirObservation }[];
}

export interface BridgeEvent {
  distinctId: string;
  event: string;
  properties: Record<string, string | number | undefined>;
  timestamp: Date | undefined;
}
