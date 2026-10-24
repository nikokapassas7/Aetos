/**
 * Which specification fields the room/system lookup shows as the "key values"
 * for each equipment type. A provisional default per type (INC-004
 * refinement); it is meant to become a firm-editable list later.
 *
 * Field names are matched against the lowercased specification name, so each
 * key value lists the names a schedule commonly uses for it.
 */
export type KeyValueDefinition = { label: string; fields: string[] };
export type EquipmentTypeKeyValues = {
  type: string;
  matches: RegExp;
  keyValues: KeyValueDefinition[];
};

export const MAX_KEY_VALUES = 4;
export const MODEL_FIELDS = ["model", "selected model", "model number"];

const electrical: KeyValueDefinition = {
  label: "Electrical",
  fields: ["electrical", "power supply", "voltage", "v/ph/hz"],
};
const coolingCapacity: KeyValueDefinition = {
  label: "Cooling capacity",
  fields: [
    "cooling capacity",
    "capacity",
    "total cooling capacity",
    "net sensible capacity",
  ],
};
const airflow: KeyValueDefinition = {
  label: "Airflow",
  fields: ["airflow", "supply airflow", "air flow"],
};
const motorPower: KeyValueDefinition = {
  label: "Motor power",
  fields: ["motor power", "motor kw", "motor hp", "power"],
};

export const KEY_VALUES_BY_TYPE: EquipmentTypeKeyValues[] = [
  {
    type: "CRAC/CRAH",
    matches: /\bcra[ch]\b|computer room air/i,
    keyValues: [
      coolingCapacity,
      airflow,
      electrical,
      {
        label: "FLA / MCA",
        fields: ["fla", "mca", "full load amps", "minimum circuit ampacity"],
      },
    ],
  },
  {
    type: "AHU / RTU",
    matches: /\b(ahu|rtu|doas)\b|air handl|rooftop/i,
    keyValues: [
      { label: "Supply airflow", fields: ["supply airflow", "airflow"] },
      coolingCapacity,
      { label: "Heating capacity", fields: ["heating capacity"] },
      electrical,
    ],
  },
  {
    type: "Chiller",
    matches: /chiller/i,
    keyValues: [
      { label: "Capacity", fields: coolingCapacity.fields },
      {
        label: "Efficiency",
        fields: ["efficiency", "kw/ton", "eer", "iplv"],
      },
      electrical,
      { label: "Refrigerant", fields: ["refrigerant"] },
    ],
  },
  {
    type: "Pump",
    matches: /pump/i,
    keyValues: [
      { label: "Flow", fields: ["flow", "flow rate"] },
      { label: "Head", fields: ["head", "total head"] },
      motorPower,
      electrical,
    ],
  },
  {
    type: "Fan",
    matches: /\bfans?\b/i,
    keyValues: [
      airflow,
      {
        label: "Static pressure",
        fields: ["static pressure", "external static pressure", "esp"],
      },
      motorPower,
      electrical,
    ],
  },
];

/** The configured key values for an equipment type, or undefined for "Other". */
export function keyValuesForType(equipmentType: string | undefined) {
  if (!equipmentType) return undefined;
  return KEY_VALUES_BY_TYPE.find((entry) => entry.matches.test(equipmentType));
}
