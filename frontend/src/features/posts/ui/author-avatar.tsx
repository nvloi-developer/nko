/* eslint-disable @next/next/no-img-element -- small avatar from Supabase Storage */
import type { PostAuthor } from '../domain/post.types';
import { authorInitials } from '../domain/post-display';

export function AuthorAvatar({ author, large }: { author: PostAuthor; large?: boolean }) {
  return (
    <span className={`ava ${large ? 'l' : ''}`} aria-hidden>
      {author.avatarUrl ? <img src={author.avatarUrl} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : authorInitials(author.nickname)}
    </span>
  );
}
