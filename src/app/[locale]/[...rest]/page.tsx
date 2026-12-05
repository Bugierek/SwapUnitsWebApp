import { notFound } from 'next/navigation';

// Any path no other route matches, in any language: the 404 page in that language (not-found.tsx
// beside the layout). Without it, a missing path would get Next's plain 404, since the root layout
// sits inside [locale].
export default function UnknownPage() {
  notFound();
}
