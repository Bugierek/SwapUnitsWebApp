import { Loader2 } from 'lucide-react';

/** A screen's spinner while its code or data loads. */
export function Loading() {
  return (
    <div className="flex justify-center py-16 text-muted-foreground">
      <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
    </div>
  );
}
