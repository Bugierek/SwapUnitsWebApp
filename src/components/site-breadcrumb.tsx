import * as React from 'react';
import Link from 'next/link';

import { T } from '@/i18n/components';
import { buildBreadcrumbJsonLd } from '@/lib/structured-data';

// The breadcrumb trail and its JSON-LD from one list, so the two can't disagree. The last item is
// the current page, shown as plain text.
export function SiteBreadcrumb({ trail }: { trail: Array<{ name: string; url: string }> }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd(trail)) }} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-2">
          {trail.map((item, index) => (
            <React.Fragment key={item.url}>
              {index > 0 && <li aria-hidden="true">/</li>}
              <li>
                {index < trail.length - 1 ? (
                  <Link href={item.url} className="transition hover:text-primary-text">
                    <T text={item.name} />
                  </Link>
                ) : (
                  <span className="text-foreground"><T text={item.name} /></span>
                )}
              </li>
            </React.Fragment>
          ))}
        </ol>
      </nav>
    </>
  );
}
