'use client';
import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { useLeadDialog } from '@/features/leads/application/lead-dialog-provider';

interface ArticleRef { id: string; title: string; author: string }
const Ctx = createContext<ArticleRef | null>(null);

export function ArticleProvider({ post, children }: { post: ArticleRef; children: ReactNode }) {
  return <Ctx.Provider value={post}>{children}</Ctx.Provider>;
}

/** Opens the lead dialog tied to the article (source BLOG_POST + post id). `toAuthor` = "Hỏi <nickname>". */
export function useArticleLead() {
  const post = useContext(Ctx);
  const lead = useLeadDialog();
  return useCallback((toAuthor?: boolean) => {
    lead.open({ source: 'BLOG_POST', post: post ? { id: post.id, title: post.title, author: toAuthor ? post.author : undefined } : undefined });
  }, [lead, post]);
}

/** Client island for Server Components: a button that opens the article lead dialog. */
export function ArticleLeadButton({ toAuthor, className = 'btn btn-primary btn-sm', children }: { toAuthor?: boolean; className?: string; children: ReactNode }) {
  const open = useArticleLead();
  return <button type="button" className={className} onClick={() => open(toAuthor)}>{children}</button>;
}
