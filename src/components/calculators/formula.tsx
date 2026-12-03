import * as React from 'react';

// A formula set in code type. No client directive, so server pages and the calculators share it.
export function Formula({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-md bg-[hsl(var(--control-background))] px-2 py-0.5 font-mono text-sm text-foreground">
      {children}
    </code>
  );
}
