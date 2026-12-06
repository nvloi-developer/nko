'use client';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Copy, List, Share2 } from 'lucide-react';
import { useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { STORAGE_KEYS } from '@/shared/constants/storage-keys';
import { browserStorage } from '@/shared/lib/storage';
import { Dialog } from '@/shared/ui/dialog';
import { Sheet } from '@/shared/ui/sheet';
import { useToast } from '@/shared/ui/toast';
import { saveProgress } from '../../application/reading-progress';
import type { LinkedPost } from '../../domain/post.types';
import { SavePostButton } from '../save-post-button';
import { useArticleLead } from './article-context';

const FS_MIN = 15;
const FS_MAX = 21;

interface Props {
  postId: string;
  title: string;
  minutes: number;
  toc: { id: string; text: string }[];
  linkedPosts: LinkedPost[];
  header: ReactNode;
  body: ReactNode;
  footer: ReactNode;
}

/** Reading experience around the article: progress bar, compact title bar, TOC with scroll-spy, font size,
 *  "Đọc tiếp" progress, link previews, share, sticky CTA on phones (mockup v3). */
export function ArticleShell({ postId, title, minutes, toc, linkedPosts, header, body, footer }: Props) {
  const t = useTranslations('posts');
  const router = useRouter();
  const toast = useToast();
  const askLead = useArticleLead();
  const prose = useRef<HTMLDivElement>(null);
  const [fs, setFs] = useState(17);
  const [pct, setPct] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [tocOpen, setTocOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [preview, setPreview] = useState<{ post: LinkedPost; x: number; y: number } | null>(null);

  useEffect(() => { const v = browserStorage.get<number>(STORAGE_KEYS.postFontSize, 17); if (v >= FS_MIN && v <= FS_MAX) setFs(v); }, []);
  const changeFs = (d: number) => setFs((cur) => { const v = Math.min(FS_MAX, Math.max(FS_MIN, cur + d)); browserStorage.set(STORAGE_KEYS.postFontSize, v); return v; });

  // progress bar + "Đọc tiếp" (saved at most every 2 s)
  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const el = prose.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      const p = total > 0 ? Math.min(100, Math.max(0, (-r.top / total) * 100)) : 100;
      setPct(p);
      const now = Date.now();
      if (now - last > 2000 && p > 3) { last = now; saveProgress(postId, p, minutes); }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [postId, minutes]);

  // TOC scroll-spy
  useEffect(() => {
    const heads = toc.map((h) => document.getElementById(h.id)).filter((x): x is HTMLElement => !!x);
    if (!heads.length) return;
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActive(vis[0].target.id);
    }, { rootMargin: '-90px 0px -65% 0px' });
    heads.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [toc]);

  // internal post links → preview card instead of leaving the page
  useEffect(() => {
    const el = prose.current;
    if (!el) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-post]');
      if (!a || e.metaKey || e.ctrlKey) return;
      const post = linkedPosts.find((p) => p.slug === a.dataset.post);
      if (!post) return;
      e.preventDefault();
      const r = a.getBoundingClientRect();
      setPreview({ post, x: Math.max(16, Math.min(r.left + window.scrollX, window.innerWidth - 316)), y: r.bottom + window.scrollY + 8 });
    };
    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, [linkedPosts]);

  const go = useCallback((id: string) => {
    setTocOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const url = () => window.location.href.split('#')[0];
  const copy = async () => {
    try { await navigator.clipboard.writeText(url()); toast.show(t('copied'), 'success'); } catch { toast.show(url(), 'info'); }
  };
  const shareFb = () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`, '_blank', 'noopener,noreferrer');
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title, url: url() }); return; } catch { /* cancelled */ } }
    setShareOpen(true);
  };

  const showBars = pct > 4;
  return (
    <>
      <div className="rprog" style={{ width: `${pct}%` }} aria-hidden />
      <div className={`minibar-t ${showBars ? 'show' : ''}`} aria-hidden={!showBars}>
        <b>{title}</b>
        <button type="button" className="btn btn-primary btn-xs" tabIndex={showBars ? 0 : -1} onClick={() => askLead()}>{t('freeConsult')}</button>
      </div>
      <div className="art-wrap">
        <div className="art-main">
          {header}
          <div className="prose" ref={prose} style={{ ['--fs' as string]: `${fs}px` }}>{body}</div>
          {footer}
          <div className="share">
            {t('shareLabel')}
            <button type="button" className="btn btn-xs zalo" onClick={() => void share()}>Zalo</button>
            <button type="button" className="btn btn-xs fb" onClick={shareFb}>Facebook</button>
            <button type="button" className="btn btn-out btn-xs" onClick={() => void copy()}><Copy className="i" aria-hidden /> {t('copyLink')}</button>
          </div>
        </div>
        <aside className="cn-desk">
          <div className="rail-a">
            {toc.length > 0 && (
              <nav className="toc" aria-label={t('toc')}>
                <div className="hd">{t('toc')}</div>
                {toc.map((h) => <a key={h.id} href={`#${h.id}`} className={active === h.id ? 'on' : undefined} onClick={(e) => { e.preventDefault(); go(h.id); }}>{h.text}</a>)}
              </nav>
            )}
            <div className="tools-a">
              <SavePostButton postId={postId} variant="label" />
              <button type="button" className="btn btn-out btn-xs" onClick={() => void share()}><Share2 className="i" aria-hidden /> {t('share')}</button>
              <button type="button" className="btn btn-out btn-xs" aria-label={t('fontDown')} onClick={() => changeFs(-1)}>A−</button>
              <button type="button" className="btn btn-out btn-xs" aria-label={t('fontUp')} onClick={() => changeFs(1)}>A+</button>
            </div>
            <div className="ctab">
              <b>{t('ctaT')}</b>
              <p>{t('ctaD')}</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => askLead()}>{t('ctaBtn')}</button>
            </div>
          </div>
        </aside>
      </div>
      {toc.length > 0 && (
        <button type="button" className="btn btn-dark btn-sm mtoc cn-mob" onClick={() => setTocOpen(true)}><List className="i" aria-hidden /> {t('toc')}</button>
      )}
      <div className={`stickycta cn-mob ${pct > 25 ? 'show' : ''}`}>
        <span><b>{t('ctaT')}</b>{t('ctaShort')}</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => askLead()}>{t('ctaBtnShort')}</button>
      </div>
      <Sheet open={tocOpen} onOpenChange={setTocOpen} title={t('toc')} closeLabel={t('close')}
        footer={<><button type="button" className="btn btn-out btn-sm" onClick={() => changeFs(-1)}>A−</button><button type="button" className="btn btn-out btn-sm" onClick={() => changeFs(1)}>A+</button><SavePostButton postId={postId} variant="label" /></>}>
        <nav className="toc" style={{ border: 0 }}>{toc.map((h) => <a key={h.id} href={`#${h.id}`} onClick={(e) => { e.preventDefault(); go(h.id); }}>{h.text}</a>)}</nav>
      </Sheet>
      <Dialog open={shareOpen} onOpenChange={setShareOpen} title={t('sharePost')} closeLabel={t('close')}>
        <div className="row wrapf" style={{ gap: 8 }}>
          <button type="button" className="btn btn-sm" style={{ background: '#1877F2', color: '#fff' }} onClick={shareFb}>Facebook</button>
          <button type="button" className="btn btn-out btn-sm" onClick={() => void copy()}><Copy className="i" aria-hidden /> {t('copyLink')}</button>
        </div>
        <p className="small muted mt16">{t('shareZaloHint')}</p>
      </Dialog>
      {preview && (
        <div className="lprev" style={{ left: preview.x, top: preview.y }} role="dialog" aria-label={t('preview')}>
          <b>{preview.post.title}</b>
          <p>{preview.post.summary}</p>
          <div className="row between">
            <button type="button" className="linkbtn" onClick={() => setPreview(null)}>{t('close')}</button>
            <button type="button" className="btn btn-primary btn-xs" onClick={() => { setPreview(null); router.push(ROUTES.post(preview.post.slug)); }}>{t('readThis')}</button>
          </div>
        </div>
      )}
    </>
  );
}
