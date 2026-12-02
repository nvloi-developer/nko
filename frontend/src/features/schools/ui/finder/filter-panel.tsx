'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { SchoolFilters } from '../../domain/school-filters';
import type { FilterGroupDef } from './filter-labels';

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

/** Reusable filter group: collapsible title, selected count, checkbox list, optional search (Ngành). */
function FilterGroup({ def, selected, onToggle }: { def: FilterGroupDef; selected: (string | number)[]; onToggle: (v: string | number) => void }) {
  const t = useTranslations('schoolFinder');
  const [closed, setClosed] = useState(false);
  const [q, setQ] = useState('');
  const options = def.searchable && q ? def.options.filter((o) => fold(o.label).includes(fold(q))) : def.options;
  const id = `fg-${def.key}`;
  return (
    <div className={`fgroup ${closed ? 'closed' : ''}`}>
      <button type="button" className="t" style={{ width: '100%', background: 'none', border: 0, padding: 0 }} aria-expanded={!closed} aria-controls={id} onClick={() => setClosed((c) => !c)}>
        <span>{def.title}{selected.length > 0 && <span className="n">{selected.length}</span>}</span>
        {closed ? <ChevronDown className="i" aria-hidden /> : <ChevronUp className="i" aria-hidden />}
      </button>
      {def.hint && !closed && <div className="xs muted">{def.hint}</div>}
      {def.searchable && <input className="inp fsearch" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('majorSearch')} aria-label={t('majorSearch')} />}
      <div className="opts" id={id} role="group" aria-label={def.title}>
        {options.map((o) => (
          <label key={String(o.value)} className="opt">
            <input type="checkbox" checked={selected.includes(o.value)} onChange={() => onToggle(o.value)} />
            <span>{o.label}{o.hint && <span className="xs muted" style={{ display: 'block' }}>{o.hint}</span>}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function FilterPanel({ groups, filters, onToggle }: { groups: FilterGroupDef[]; filters: SchoolFilters; onToggle: (g: FilterGroupDef['key'], v: string | number) => void }) {
  return <>{groups.map((g) => <FilterGroup key={g.key} def={g} selected={filters[g.key] as (string | number)[]} onToggle={(v) => onToggle(g.key, v)} />)}</>;
}
