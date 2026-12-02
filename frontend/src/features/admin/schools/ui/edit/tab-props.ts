import type { SchoolForm, SchoolFormErrors } from '../../domain/school-form';

/** Every editor tab edits the same in-memory form; one Save sends the whole school aggregate. */
export interface SchoolTabProps {
  f: SchoolForm;
  update: (fn: (s: SchoolForm) => SchoolForm) => void;
  readOnly: boolean;
  errors: SchoolFormErrors;
}

export interface Option { value: string; label: string }
