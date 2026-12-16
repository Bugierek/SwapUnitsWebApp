import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.swapunits.app',
  appName: 'SwapUnits',
  webDir: 'dist',
  plugins: {
    // FX rates and BTC prices come from swapunits.com/api, which sends no CORS headers; native
    // HTTP fetches them outside the WebView, so the site needs no change for the app.
    CapacitorHttp: { enabled: true },
    // Edge to edge (Android 15+): the page draws under the status and navigation bars and pads by
    // the --safe-area-inset-* variables this injects (src/app.css).
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover' },
  },
  android: {
    // Light background behind the WebView while it starts (the site's light background).
    backgroundColor: '#f8fafc',
  },
};

export default config;
