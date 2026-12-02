'use client';
/** Mockup .tgl switch for table cells (featured, published, active). */
export function Toggle({ checked, onChange, label, disabled, title }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; title?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} title={title} disabled={disabled} className={`tgl ${checked ? 'on' : ''}`} onClick={(e) => { e.stopPropagation(); onChange(!checked); }} />
  );
}
