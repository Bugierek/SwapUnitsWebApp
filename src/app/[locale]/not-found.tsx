'use client';

import Link from '@/i18n/link';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/hooks';

export default function NotFound() {
  const t = useT();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
      <h1 className="text-2xl font-semibold">{t('Page not found')}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        {t("The page you are trying to reach doesn't exist. Check the address or head back to the converter.")}
      </p>
      <Button asChild>
        <Link href="/">{t('Return to SwapUnits')}</Link>
      </Button>
    </main>
  );
}
