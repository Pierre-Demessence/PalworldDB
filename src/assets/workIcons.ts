import type { WorkName } from '@/domain/works';

import Cooling from '@/assets/works/Cooling.webp';
import Farming from '@/assets/works/Farming.webp';
import Gathering from '@/assets/works/Gathering.webp';
import GeneratingElectricity from '@/assets/works/GeneratingElectricity.webp';
import Handiwork from '@/assets/works/Handiwork.webp';
import Kindling from '@/assets/works/Kindling.webp';
import Lumbering from '@/assets/works/Lumbering.webp';
import Medicine from '@/assets/works/Medicine.webp';
import Mining from '@/assets/works/Mining.webp';
import Planting from '@/assets/works/Planting.webp';
import Transporting from '@/assets/works/Transporting.webp';
import Watering from '@/assets/works/Watering.webp';

export const WORK_ICONS: Record<WorkName, string> = {
  Kindling,
  Watering,
  Planting,
  GeneratingElectricity,
  Handiwork,
  Gathering,
  Lumbering,
  Mining,
  Medicine,
  Cooling,
  Transporting,
  Farming,
};
