import type { ReactNode } from 'react';

/** Pass-through: the real root layouts (<html>) are app/[locale]/layout.tsx (website) and app/admin/layout.tsx (CMS). */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
