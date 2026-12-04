'use client';

// A category page's Notes cell in the chosen language (the page is a server component; its messages
// come from describeUnitNoteMessages in lib/unit-notations).
import { useT } from '@/i18n/hooks';
import { joinUnitNotes, type NotationMessage } from '@/lib/unit-notations';

export function UnitNotesCell({ messages }: { messages: NotationMessage[] }) {
  const t = useT();
  return <>{joinUnitNotes(messages, t) ?? '—'}</>;
}
