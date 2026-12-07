import { useTranslations } from 'next-intl';

const STEPS = [1, 2, 3, 4, 5] as const;

/** "Hành trình 5 bước cùng NKO" (home + Về chúng tôi). */
export function StepsSection() {
  const t = useTranslations('home.steps');
  return (
    <section className="sec steps-sec" aria-labelledby="steps-t">
      <div className="wrap">
        <p className="lbl">{t('label')}</p>
        <h2 className="h2" id="steps-t">{t('title')}</h2>
        <ol className="steps5">{STEPS.map((n) => <li key={n}><span className="n">{n}</span><h4>{t(`s${n}t`)}</h4><p>{t(`s${n}d`)}</p></li>)}</ol>
      </div>
    </section>
  );
}
