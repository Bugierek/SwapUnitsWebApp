package com.swapunits.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The page's side of the home screen widget (src/widget-sync.ts): it hands over the rows to show,
 * already worked out with the website's conversion code and formatted in the app's language, and
 * asks the launcher to place the widget.
 */
@CapacitorPlugin(name = "SwapUnitsWidget")
public class SwapUnitsWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        JSObject data = call.getData();
        Context context = getContext();
        context.getSharedPreferences(SwapUnitsWidget.PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(SwapUnitsWidget.KEY_DATA, data.toString())
            .apply();
        SwapUnitsWidget.updateAll(context);
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        JSObject result = new JSObject();
        result.put("placed", manager.getAppWidgetIds(new ComponentName(getContext(), SwapUnitsWidget.class)).length);
        result.put("canPin", Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager.isRequestPinAppWidgetSupported());
        call.resolve(result);
    }

    /** Asks the launcher to add the widget (it shows its own confirmation). */
    @PluginMethod
    public void pin(PluginCall call) {
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || !manager.isRequestPinAppWidgetSupported()) {
            call.reject("unsupported");
            return;
        }
        boolean requested = manager.requestPinAppWidget(new ComponentName(getContext(), SwapUnitsWidget.class), null, null);
        JSObject result = new JSObject();
        result.put("requested", requested);
        call.resolve(result);
    }
}
