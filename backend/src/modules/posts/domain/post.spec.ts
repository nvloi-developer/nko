import { documentPostSlugs, documentSchoolIds, readingMinutes, safeHref, sanitizePostDocument } from './post-document';
import { assertReadyToPublish, normalizePostContent, slugify } from './post';
import { assertCanReview, assertCanSubmit, cleanReviewNote, editTarget, workflowTab } from './post-workflow';

const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const doc = (...content: unknown[]) => ({ type: 'doc', content });
const SCHOOL = '3f1c2a8e-1111-4c2b-9a77-0123456789ab';

describe('post document', () => {
  it('keeps allowed nodes and normalises attributes', () => {
    const out = sanitizePostDocument(doc(
      { type: 'heading', attrs: { level: 4 }, content: [{ type: 'text', text: 'Giấy tờ' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Xem', marks: [{ type: 'bold' }, { type: 'link', attrs: { href: '/cam-nang/visa-d4', target: '_blank' } }] }] },
      { type: 'nkoCost', attrs: { title: 'Năm đầu', rows: [{ label: 'Học phí', krw: '6800000.4' }], extra: 1 } },
      { type: 'nkoSchools', attrs: { schoolIds: [SCHOOL, SCHOOL] } },
    ));
    expect(out.content?.[0].attrs).toEqual({ level: 2 });
    expect(out.content?.[1].content?.[0].marks).toEqual([{ type: 'bold' }, { type: 'link', attrs: { href: '/cam-nang/visa-d4' } }]);
    expect(out.content?.[2].attrs).toEqual({ title: 'Năm đầu', note: '', rows: [{ label: 'Học phí', krw: 6800000 }] });
    expect(documentSchoolIds(out)).toEqual([SCHOOL]);
    expect(documentPostSlugs(out)).toEqual(['visa-d4']);
  });

  it('rejects unknown blocks, unsafe links and non-https images', () => {
    expect(() => sanitizePostDocument(doc({ type: 'script' }))).toThrow('Block not allowed');
    expect(() => safeHref('javascript:alert(1)')).toThrow('Link not allowed');
    expect(() => safeHref('//evil.com')).toThrow('Link not allowed');
    expect(safeHref('https://nko.vn/vi/cam-nang/a')).toBe('https://nko.vn/vi/cam-nang/a');
    expect(() => sanitizePostDocument(doc({ type: 'image', attrs: { src: 'http://x/a.png' } }))).toThrow('https');
    expect(() => sanitizePostDocument(doc({ type: 'paragraph', content: [p('x')] }))).toThrow('only hold text');
    expect(() => sanitizePostDocument({ type: 'paragraph' })).toThrow('doc node');
  });

  it('estimates reading time from visible text', () => {
    expect(readingMinutes(sanitizePostDocument(doc(p('ngắn'))))).toBe(1);
    expect(readingMinutes(sanitizePostDocument(doc(p(Array(1100).fill('từ').join(' ')))))).toBe(5);
  });
});

describe('post content', () => {
  const base = { slug: '', categoryId: 'c', coverUrl: null, stages: [3, 3, 1], schoolIds: [], translations: [
    { locale: 'vi' as const, title: 'Hồ sơ xin visa D-4: Đủ giấy tờ', summary: 'Tóm tắt', quickAnswers: [' a ', ''], body: doc(p('Nội dung')) },
    { locale: 'en' as const, title: '', summary: '', quickAnswers: [], body: doc() },
  ] };

  it('slugifies Vietnamese titles and drops empty optional languages', () => {
    expect(slugify('Đổi visa D-4 → D-2: lệ phí?')).toBe('doi-visa-d-4-d-2-le-phi');
    const c = normalizePostContent(base);
    expect(c.slug).toBe('ho-so-xin-visa-d-4-du-giay-to');
    expect(c.translations.map((t) => t.locale)).toEqual(['vi']);
    expect(c.translations[0].quickAnswers).toEqual(['a']);
    expect(c.stages).toEqual([3, 1]);
  });

  it('requires a Vietnamese title, known stages and complete languages before review', () => {
    expect(() => normalizePostContent({ ...base, translations: [{ ...base.translations[0], title: ' ' }] })).toThrow('Invalid post');
    expect(() => normalizePostContent({ ...base, stages: [7] })).toThrow('Invalid post');
    const draft = normalizePostContent({ ...base, translations: [{ ...base.translations[0], summary: '', body: doc() }] });
    expect(() => assertReadyToPublish(draft)).toThrow('not ready');
    expect(() => assertReadyToPublish(normalizePostContent(base))).not.toThrow();
  });
});

describe('post workflow', () => {
  const admin = { id: 'a', isSuperAdmin: false };
  const sup = { id: 's', isSuperAdmin: true };
  it('sends edits of published posts to a revision and locks posts under review for admins', () => {
    expect(editTarget({ status: 'DRAFT', authorId: 'a', revisionStatus: null }, admin)).toBe('post');
    expect(editTarget({ status: 'PUBLISHED', authorId: 'a', revisionStatus: null }, admin)).toBe('revision');
    expect(() => editTarget({ status: 'IN_REVIEW', authorId: 'a', revisionStatus: null }, admin)).toThrow('waiting for review');
    expect(() => editTarget({ status: 'DRAFT', authorId: 'b', revisionStatus: null }, admin)).toThrow('Not your post');
    expect(editTarget({ status: 'IN_REVIEW', authorId: 'b', revisionStatus: null }, sup)).toBe('post');
  });
  it('lets only super_admin review and requires a note to return', () => {
    expect(assertCanSubmit({ status: 'RETURNED', authorId: 'a', revisionStatus: null }, admin)).toBe('post');
    expect(() => assertCanReview({ status: 'IN_REVIEW', authorId: 'a', revisionStatus: null }, admin)).toThrow('super_admin');
    expect(assertCanReview({ status: 'PUBLISHED', authorId: 'a', revisionStatus: 'IN_REVIEW' }, sup)).toBe('revision');
    expect(() => assertCanReview({ status: 'DRAFT', authorId: 'a', revisionStatus: null }, sup)).toThrow('Nothing');
    expect(() => cleanReviewNote('  ')).toThrow('note is required');
    expect(workflowTab({ status: 'PUBLISHED', revisionStatus: 'IN_REVIEW' })).toBe('IN_REVIEW');
  });
});
