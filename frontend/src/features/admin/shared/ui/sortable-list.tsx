'use client';
import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';

export const moveItem = <T,>(list: T[], from: number, to: number): T[] => {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
};

/** Reorderable list: native drag & drop + ↑/↓ buttons (keyboard friendly, no extra library). */
export function SortableList<T>({ items, onReorder, render, keyOf, disabled }: { items: T[]; onReorder: (next: T[]) => void; render: (item: T, index: number) => ReactNode; keyOf: (item: T, index: number) => string; disabled?: boolean }) {
  const t = useTranslations('admin.common');
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  return (
    <ul className="sortable mt8">
      {items.map((it, i) => (
        <li key={keyOf(it, i)} className={[drag === i ? 'dragging' : '', over === i && drag !== i ? 'drop-target' : ''].join(' ')}
          draggable={!disabled}
          onDragStart={() => setDrag(i)}
          onDragOver={(e) => { if (drag !== null) { e.preventDefault(); setOver(i); } }}
          onDragEnd={() => { setDrag(null); setOver(null); }}
          onDrop={(e) => { e.preventDefault(); if (drag !== null) onReorder(moveItem(items, drag, i)); setDrag(null); setOver(null); }}>
          {!disabled && <span className="hd" title={t('dragHint')} aria-hidden><GripVertical className="i" /></span>}
          <div style={{ flex: 1, minWidth: 0 }}>{render(it, i)}</div>
          {!disabled && (
            <span className="row" style={{ gap: 2 }}>
              <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} aria-label={t('moveUp')} disabled={i === 0} onClick={() => onReorder(moveItem(items, i, i - 1))}><ArrowUp className="i" /></button>
              <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} aria-label={t('moveDown')} disabled={i === items.length - 1} onClick={() => onReorder(moveItem(items, i, i + 1))}><ArrowDown className="i" /></button>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
