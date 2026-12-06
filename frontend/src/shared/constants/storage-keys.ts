/** Browser storage keys (one place, prefixed). */
export const STORAGE_KEYS = {
  favorites: 'nko.favorites.v1', // guest favorite school ids
  compare: 'nko.compare.v1', // [{ id, slug }]
  compareCoachDone: 'nko.compareCoach.v1',
  leadContact: 'nko.leadContact.v1', // { name, phone } after a consented submit
  savedPosts: 'nko.savedPosts.v1', // guest saved post ids
  readingProgress: 'nko.reading.v1', // { [postId]: { pct, left, at } } — "Đọc tiếp"
  postChecklists: 'nko.checklists.v1', // { [postId:index]: boolean[] }
  postFontSize: 'nko.postFont.v1',
} as const;

export const COOKIES = {
  visitor: 'nko_vid', // 1 year, anonymous
  session: 'nko_sid', // 30 min sliding
  locale: 'NEXT_LOCALE',
} as const;
export const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
export const SESSION_COOKIE_MAX_AGE = 60 * 30;
