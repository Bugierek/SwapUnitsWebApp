// The app's section and tile classes. Tiles are the website's (src/components/home-browse-links.tsx);
// sections aren't cards, unlike the homepage's.

/** A section of a list screen: no card in the app (see app.css), just its heading and content. */
export const CARD_CLASS = 'px-2 py-2';

export const TILE_CLASS =
  'group flex h-full w-full items-center gap-3 rounded-xl border border-border/60 bg-background/80 px-3 py-2.5 text-left shadow-sm transition active:border-primary/50 active:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
