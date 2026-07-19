/**
 * The 12 Palworld Work Suitabilities.
 *
 * `WORK_NAMES` is the canonical key order used in `pals.json`.
 * `WORK_PRIORITY` is the condensation tie-break order: Farming wins first, then
 * the in-game stat-screen order (see rankup_rules.md, Rule 3).
 */
export const WORK_NAMES = [
  'Kindling',
  'Watering',
  'Planting',
  'GeneratingElectricity',
  'Handiwork',
  'Gathering',
  'Lumbering',
  'Mining',
  'Medicine',
  'Cooling',
  'Transporting',
  'Farming',
] as const;

export type WorkName = typeof WORK_NAMES[number];

export type WorkMap = Record<WorkName, number>;

export const WORK_PRIORITY: readonly WorkName[] = [
  'Farming',
  'Kindling',
  'Watering',
  'Planting',
  'GeneratingElectricity',
  'Handiwork',
  'Gathering',
  'Lumbering',
  'Mining',
  'Medicine',
  'Cooling',
  'Transporting',
];

export const WORK_LABELS: Record<WorkName, string> = {
  Kindling: 'Kindling',
  Watering: 'Watering',
  Planting: 'Planting',
  GeneratingElectricity: 'Generating Electricity',
  Handiwork: 'Handiwork',
  Gathering: 'Gathering',
  Lumbering: 'Lumbering',
  Mining: 'Mining',
  Medicine: 'Medicine Production',
  Cooling: 'Cooling',
  Transporting: 'Transporting',
  Farming: 'Farming',
};
