import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';

export interface FieldProps {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: ReactElement<{ id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean; className?: string }>;
  className?: string;
  labelExtra?: ReactNode;
}

/** Label + control + hint/error, wired with aria-describedby (nko-ui-design-system §3). */
export function Field({ label, error, hint, required, children, className, labelExtra }: FieldProps) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(' ') || undefined;
  const control = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id ?? id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
        className: [children.props.className, error ? 'input-err' : ''].filter(Boolean).join(' '),
      })
    : children;
  return (
    <div className={['field', className].filter(Boolean).join(' ')}>
      <label htmlFor={children.props.id ?? id}>{label}{required ? ' *' : ''}{labelExtra}</label>
      {control}
      {hint && <div className="hint" id={`${id}-hint`}>{hint}</div>}
      {error && <div className="err" id={`${id}-err`} role="alert">{error}</div>}
    </div>
  );
}
