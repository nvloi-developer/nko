import Link from 'next/link';

/** Paths outside any locale/CMS root layout (rare: middleware localises almost everything). Plain page, no providers. */
export default function GlobalNotFound() {
  return (
    <html lang="vi">
      <body style={{ fontFamily: 'system-ui, sans-serif', background: '#F3EEE3', color: '#1C1A15', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0 }}>
        <main style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontWeight: 500 }}>404</h1>
          <p>Không tìm thấy trang · Page not found</p>
          <Link href="/" style={{ color: '#7F602E' }}>NKO</Link>
        </main>
      </body>
    </html>
  );
}
