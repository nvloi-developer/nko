import { describe, expect, it } from 'vitest';
import { cleanBlock, youtubeId } from './post-blocks';
import { docEmpty, editState, isLocked, makePrimary, readyErrors, slugify, toForm, toggleStage, toPayload } from './post-admin';

describe('post admin helpers', () => {
  it('edit state and lock rules', () => {
    expect(editState({ status: 'PUBLISHED', revisionStatus: 'IN_REVIEW' })).toBe('REVISION_IN_REVIEW');
    expect(editState({ status: 'DRAFT', revisionStatus: null })).toBe('DRAFT');
    expect(isLocked({ status: 'IN_REVIEW', revision: null }, false)).toBe('inReview');
    expect(isLocked({ status: 'IN_REVIEW', revision: null }, true)).toBeNull();
    expect(isLocked({ status: 'ARCHIVED', revision: null }, true)).toBe('archived');
  });
  it('slug, stages, empty doc', () => {
    expect(slugify('Đi Hàn Quốc: chi phí năm 2026!')).toBe('di-han-quoc-chi-phi-nam-2026');
    expect(toggleStage([2, 4], 4)).toEqual([2]);
    expect(makePrimary([2, 4], 4)).toEqual([4, 2]);
    expect(docEmpty({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '  ' }] }] })).toBe(true);
    expect(docEmpty({ type: 'doc', content: [{ type: 'nkoTip', attrs: { text: 'x' } }] })).toBe(false);
  });
  it('VI required, other languages only when started; payload drops empty languages', () => {
    const f = toForm(null, 'cat');
    expect(readyErrors(f).map((e) => `${e.locale}.${e.field}`)).toEqual(['vi.title', 'vi.summary', 'vi.body']);
    f.tr.vi = { title: ' Tiêu đề ', summary: 'Tóm tắt', quickAnswers: ['a', '', ' b '], body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }] } };
    f.tr.ko.title = '제목';
    expect(readyErrors(f).map((e) => `${e.locale}.${e.field}`)).toEqual(['ko.summary', 'ko.body']);
    f.tr.ko.title = '';
    const p = toPayload(f, 'submit');
    expect(p.translations.map((t) => t.locale)).toEqual(['vi']);
    expect(p.translations[0]).toMatchObject({ title: 'Tiêu đề', quickAnswers: ['a', 'b'] });
  });
  it('blocks: youtube links, cleaning, safe urls', () => {
    expect(youtubeId('https://youtu.be/dQw4w9WgXcQ?t=3')).toBe('dQw4w9WgXcQ');
    expect(youtubeId('https://www.youtube.com/watch?list=x&v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeId('https://vimeo.com/1')).toBeNull();
    expect(cleanBlock('nkoFaq', { items: [{ q: 'Q', a: '' }] })).toEqual({ error: 'needItem' });
    expect(cleanBlock('nkoCost', { title: '', note: '', rows: [{ label: ' Học phí ', krw: 1000.4 }, { label: '', krw: 5 }] })).toEqual({ attrs: { title: '', note: '', rows: [{ label: 'Học phí', krw: 1000 }] } });
    expect(cleanBlock('nkoScholarship', { title: 'H', url: '//evil.example' })).toEqual({ error: 'badUrl' });
    expect(cleanBlock('nkoScholarship', { title: 'H', url: '/cam-nang/x' })).toMatchObject({ attrs: { url: '/cam-nang/x' } });
    expect(cleanBlock('image', { src: 'http://x/y.png' })).toEqual({ error: 'needImage' });
  });
});
