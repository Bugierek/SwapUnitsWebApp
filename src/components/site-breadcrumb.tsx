import * as React from 'react';
import Link from '@/i18n/link';

import { T } from '@/i18n/components';
import { BreadcrumbJsonLd } from '@/components/breadcrumb-json-ld';

// The breadcrumb trail and its JSON-LD from one list, so the two can't disagree, both in the
// page's language (names are messages, with `vars` for their placeholders). The last item is the
// current page, shown as plain text.
export type Crumb = { name: string; url: string; vars?: Record<string, string> };

export function SiteBreadcrumb({ trail }: { trail: Crumb[] }) {
  return (
    <>
      <BreadcrumbJsonLd trail={trail} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-2">
          {trail.map((item, index) => (
            <React.Fragment key={item.url}>
              {index > 0 && <li aria-hidden="true">/</li>}
              <li>
                {index < trail.length - 1 ? (
                  <Link href={item.url} className="transition hover:text-primary-text">
                    <T text={item.name} vars={item.vars} />
                  </Link>
                ) : (
                  <span className="text-foreground"><T text={item.name} vars={item.vars} /></span>
                )}
              </li>
            </React.Fragment>
          ))}
        </ol>
      </nav>
    </>
  );
}
