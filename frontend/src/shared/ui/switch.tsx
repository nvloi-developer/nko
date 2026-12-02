'use client';
/** Mockup .switch toggle (role=switch). */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={`switch ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)} style={{ background: 'none', border: 0 }}>
      <i aria-hidden />{label}
    </button>
  );
}
