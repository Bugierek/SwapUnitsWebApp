'use client';

import Link from '@/i18n/link';
import { useT } from '@/i18n/hooks';
import type { ConversionSource } from '@/lib/conversion-sources';

/** One citation under a conversion. Titles and summaries are quoted from English pages, so they
 * are marked lang="en" (check-pages skips them; translators and screen readers know). */
export function ConversionSourceItem({ source, linkClassName }: { source: ConversionSource; linkClassName: string }) {
  const t = useT();
  const linkClass = `font-semibold ${linkClassName} underline-offset-2 hover:underline`;
  return (
    <li className="leading-relaxed">
      <p lang="en" className="text-sm font-semibold text-foreground">{source.title}</p>
      <p className="mt-1">
        <span lang="en">
          <span className="font-medium text-foreground">{source.organization}</span>. {source.summary}
        </span>{' '}
        <a href={source.url} target="_blank" rel="noreferrer noopener" className={linkClass}>
          {t('View source')}
        </a>
        {source.id === 'nist-guide-si' && (
          <>
            {' '}·{' '}
            <Link href="/standards/nist-si-tenfold" className={linkClass}>
              {t('View SI table')}
            </Link>
          </>
        )}
      </p>
    </li>
  );
}
