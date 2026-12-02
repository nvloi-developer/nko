'use client';
import { useId } from 'react';
import { useTranslations } from 'next-intl';
import { House, School } from 'lucide-react';
import { TRACKS, type Track } from '@/shared/constants/enums';

const ICONS = { STUDY_FROM_VN: House, MAJOR_IN_KR: School } as const;
const DESC = { STUDY_FROM_VN: 'vnD', MAJOR_IN_KR: 'krD' } as const;

/** Two radio cards (STUDY_FROM_VN / MAJOR_IN_KR) — register, onboarding and account share it. */
export function ProfileTypePicker({ value, onChange, name, invalid, describedBy, labelledBy }: { value: Track | null | undefined; onChange: (v: Track) => void; name?: string; invalid?: boolean; describedBy?: string; labelledBy?: string }) {
  const t = useTranslations();
  const auto = useId();
  return (
    <div className="ptype" role="radiogroup" aria-labelledby={labelledBy} aria-invalid={invalid || undefined} aria-describedby={describedBy}>
      {TRACKS.map((k) => {
        const Icon = ICONS[k];
        return (
          <label key={k} className={value === k ? 'on' : undefined}>
            <input type="radio" name={name ?? auto} value={k} checked={value === k} onChange={() => onChange(k)} />
            <Icon className="i" aria-hidden />
            <b>{t(`enums.track.${k}`)}</b>
            <span>{t(`auth.${DESC[k]}`)}</span>
          </label>
        );
      })}
    </div>
  );
}
