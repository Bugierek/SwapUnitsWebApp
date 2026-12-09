import * as React from 'react';
import { cn } from '@/lib/utils';

// The feet-and-inches reading beside an amount in ft or in, "(6 ft 2.8 in)", quieter than the
// amount itself. `text` is already in the page's number format. No client directive, so server
// and client components share it.
export function FeetInches({ text, className }: { text: string; className?: string }) {
  return <span className={cn('whitespace-nowrap font-normal text-muted-foreground', className)}> ({text})</span>;
}
