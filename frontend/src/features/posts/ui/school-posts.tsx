import { getTranslations } from 'next-intl/server';
import { postServerRepository } from '../infrastructure/post.server-repository';
import { PostCard } from './post-card';

/** "Bài viết liên quan" on a school page: published articles that list this school. Hidden when there are none. */
export async function SchoolPosts({ schoolId }: { schoolId: string }) {
  const posts = await postServerRepository.forSchool(schoolId);
  if (!posts.length) return null;
  const t = await getTranslations('posts');
  return (
    <section className="wrap" style={{ paddingBottom: 48 }} aria-labelledby="school-posts-t">
      <h2 className="h2" id="school-posts-t">{t('schoolPostsT')}</h2>
      <p className="small muted" style={{ margin: '4px 0 0' }}>{t('schoolPostsD')}</p>
      <div className="pgrid mt16">{posts.map((p) => <PostCard key={p.id} post={p} />)}</div>
    </section>
  );
}
