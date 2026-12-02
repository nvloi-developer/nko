import { notFound } from 'next/navigation';

/** Unknown website paths → the localised 404 inside the site shell (header, footer, tab bar). */
export default function CatchAll() {
  notFound();
}
