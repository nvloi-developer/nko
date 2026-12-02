import { IntakeMonth } from '../../../shared/domain/constants/enums';
import { SchoolDetail } from '../application/school.read-models';

const INTAKE_ORDER: IntakeMonth[] = ['MARCH', 'JUNE', 'SEPTEMBER', 'DECEMBER'];
export const sortIntakes = (list: IntakeMonth[]): IntakeMonth[] =>
  [...new Set(list)].sort((a, b) => INTAKE_ORDER.indexOf(a) - INTAKE_ORDER.indexOf(b));

export const presentSchoolDetail = (d: SchoolDetail) => ({
  ...d,
  intakes: sortIntakes(d.intakes),
  programs: d.programs.map((p) => ({ ...p, intakes: sortIntakes(p.intakes) })),
});
