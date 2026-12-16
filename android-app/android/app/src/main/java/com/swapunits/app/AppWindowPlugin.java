package com.swapunits.app;

import android.graphics.Color;
import android.view.View;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Paints the window behind the WebView in the page's background colour. On WebView versions before
 * 140, Capacitor pads the WebView out of the status and navigation bars instead of drawing under
 * them, and the padding shows the window: without this it stays light under the dark theme.
 * Called by src/native.ts whenever the theme changes.
 */
@CapacitorPlugin(name = "AppWindow")
public class AppWindowPlugin extends Plugin {

    @PluginMethod
    public void setBackgroundColor(PluginCall call) {
        String color = call.getString("color");
        if (color == null) {
            call.reject("color is required");
            return;
        }
        final int parsed;
        try {
            parsed = Color.parseColor(color);
        } catch (IllegalArgumentException error) {
            call.reject("not a colour: " + color);
            return;
        }
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().getDecorView().setBackgroundColor(parsed);
            View parent = (View) getBridge().getWebView().getParent();
            if (parent != null) parent.setBackgroundColor(parsed);
            call.resolve();
        });
    }
}
