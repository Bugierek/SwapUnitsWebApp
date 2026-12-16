// Stands in for the website's top bar and footer (vite.config.ts aliases @/components/site-topbar
// and @/components/footer here): the app has its own header and tab bar, so the site's pages it
// shows (a pair page, the SI prefix table) render without them.

export function SiteTopbar(_props: Record<string, unknown>) {
  return null;
}

export function Footer() {
  return null;
}
