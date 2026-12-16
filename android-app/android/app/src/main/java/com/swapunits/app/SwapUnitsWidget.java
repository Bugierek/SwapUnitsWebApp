package com.swapunits.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.math.MathContext;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.DateFormat;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The home screen widget: up to four conversions, the user's favorites first (written by the app
 * through SwapUnitsWidgetPlugin, which also computes every non-currency value with the website's
 * conversion code). Currency and bitcoin rows are worked out here from swapunits.com's rates
 * (ECB reference rates, EUR base; BTC = bitcoin per EUR), refreshed every 30 minutes by the system
 * and by the refresh button. Tapping a row opens the app on that pair (swapunits://convert?...).
 */
public class SwapUnitsWidget extends AppWidgetProvider {

    static final String PREFS = "swapunits_widget";
    static final String KEY_DATA = "data";
    static final String KEY_RATES = "rates";
    static final String KEY_RATES_FETCHED_AT = "ratesFetchedAt";
    static final String ACTION_REFRESH = "com.swapunits.app.WIDGET_REFRESH";

    private static final String RATES_URL = "https://swapunits.com/api/fx?base=EUR&btc=1&symbols=";
    private static final long RATES_MAX_AGE_MS = 30 * 60 * 1000L;
    private static final int[][] ROW_IDS = {
        { R.id.widget_row1, R.id.widget_row1_from, R.id.widget_row1_value },
        { R.id.widget_row2, R.id.widget_row2_from, R.id.widget_row2_value },
        { R.id.widget_row3, R.id.widget_row3_from, R.id.widget_row3_value },
        { R.id.widget_row4, R.id.widget_row4_from, R.id.widget_row4_value },
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] widgetIds) {
        render(context);
        refreshRatesIfNeeded(context, false);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            render(context);
            refreshRatesIfNeeded(context, true);
        }
    }

    /** Re-renders every placed widget (after the app wrote new rows). */
    static void updateAll(Context context) {
        render(context);
        refreshRatesIfNeeded(context, false);
    }

    private static int[] widgetIds(Context context) {
        return AppWidgetManager.getInstance(context).getAppWidgetIds(new ComponentName(context, SwapUnitsWidget.class));
    }

    // ---- Rates -----------------------------------------------------------------------------------

    /** Fetches the rates the currency rows need, off the main thread, when they're missing or stale. */
    private static void refreshRatesIfNeeded(Context context, boolean force) {
        final Context app = context.getApplicationContext();
        JSONObject data = readJson(app, KEY_DATA);
        if (data == null) return;
        Set<String> codes = rateCodes(data);
        if (codes.isEmpty()) return;
        SharedPreferences prefs = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long age = System.currentTimeMillis() - prefs.getLong(KEY_RATES_FETCHED_AT, 0);
        JSONObject cached = readJson(app, KEY_RATES);
        if (!force && cached != null && age < RATES_MAX_AGE_MS && hasRates(cached, codes)) return;

        new Thread(() -> {
            try {
                StringBuilder symbols = new StringBuilder();
                for (String code : codes) {
                    if (code.equals("EUR") || code.equals("BTC") || code.equals("sat")) continue;
                    if (symbols.length() > 0) symbols.append(',');
                    symbols.append(code);
                }
                HttpURLConnection connection = (HttpURLConnection) new URL(RATES_URL + symbols).openConnection();
                connection.setConnectTimeout(10000);
                connection.setReadTimeout(10000);
                try {
                    if (connection.getResponseCode() != 200) return;
                    StringBuilder body = new StringBuilder();
                    try (BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream(), StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = reader.readLine()) != null) body.append(line);
                    }
                    JSONObject response = new JSONObject(body.toString());
                    if (!response.has("rates")) return;
                    prefs.edit()
                        .putString(KEY_RATES, response.toString())
                        .putLong(KEY_RATES_FETCHED_AT, System.currentTimeMillis())
                        .apply();
                    render(app);
                } finally {
                    connection.disconnect();
                }
            } catch (Exception error) {
                // Offline or the API down: the widget keeps the last rates it had.
            }
        }).start();
    }

    private static Set<String> rateCodes(JSONObject data) {
        Set<String> codes = new LinkedHashSet<>();
        JSONArray rows = data.optJSONArray("rows");
        if (rows == null) return codes;
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row != null && row.optBoolean("live")) {
                codes.add(row.optString("from"));
                codes.add(row.optString("to"));
            }
        }
        return codes;
    }

    private static boolean hasRates(JSONObject response, Set<String> codes) {
        JSONObject rates = response.optJSONObject("rates");
        if (rates == null) return false;
        for (String code : codes) {
            if (rateFor(rates, code) == null) return false;
        }
        return true;
    }

    /** Units of a code per euro: EUR is 1, BTC comes as bitcoin per EUR, sat is 100 million to the bitcoin. */
    private static Double rateFor(JSONObject rates, String code) {
        if (code.equals("EUR")) return 1.0;
        if (code.equals("sat")) {
            return rates.has("BTC") ? rates.optDouble("BTC") * 100_000_000d : null;
        }
        return rates.has(code) ? rates.optDouble(code) : null;
    }

    // ---- Rendering -------------------------------------------------------------------------------

    static void render(Context context) {
        int[] ids = widgetIds(context);
        if (ids.length == 0) return;
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_swapunits);
        JSONObject data = readJson(context, KEY_DATA);
        JSONObject ratesResponse = readJson(context, KEY_RATES);
        JSONObject rates = ratesResponse != null ? ratesResponse.optJSONObject("rates") : null;

        views.setOnClickPendingIntent(R.id.widget_header, openApp(context, null, 0));
        views.setOnClickPendingIntent(R.id.widget_refresh, refresh(context));

        JSONArray rows = data != null ? data.optJSONArray("rows") : null;
        boolean empty = rows == null || rows.length() == 0;
        views.setViewVisibility(R.id.widget_empty, empty ? View.VISIBLE : View.GONE);
        views.setOnClickPendingIntent(R.id.widget_empty, openApp(context, null, 0));

        Locale locale = data != null ? Locale.forLanguageTag(data.optString("intlLocale", "en-US")) : Locale.US;
        boolean decimalComma = data != null && data.optBoolean("decimalComma");
        boolean anyLive = false;

        for (int i = 0; i < ROW_IDS.length; i++) {
            JSONObject row = rows != null && i < rows.length() ? rows.optJSONObject(i) : null;
            if (row == null) {
                views.setViewVisibility(ROW_IDS[i][0], View.GONE);
                continue;
            }
            String value;
            if (row.optBoolean("live")) {
                anyLive = true;
                Double from = rates != null ? rateFor(rates, row.optString("from")) : null;
                Double to = rates != null ? rateFor(rates, row.optString("to")) : null;
                value = from != null && to != null && from != 0
                    ? formatNumber(to / from, locale, decimalComma) + " " + row.optString("to")
                    : "…";
            } else {
                value = row.optString("value");
            }
            views.setViewVisibility(ROW_IDS[i][0], View.VISIBLE);
            views.setTextViewText(ROW_IDS[i][1], row.optString("label"));
            views.setTextViewText(ROW_IDS[i][2], value);
            views.setContentDescription(ROW_IDS[i][0], row.optString("label") + " = " + value);
            views.setOnClickPendingIntent(ROW_IDS[i][0], openApp(context, row, i + 1));
        }

        String note = "";
        if (anyLive && data != null) {
            String date = ratesResponse != null ? formatRateDate(ratesResponse.optString("date"), locale) : null;
            note = date != null
                ? data.optString("ratesNote", "ECB rates, {date}").replace("{date}", date)
                : data.optString("ratesPending", "");
        }
        views.setTextViewText(R.id.widget_note, note);
        views.setViewVisibility(R.id.widget_note, note.isEmpty() ? View.GONE : View.VISIBLE);
        views.setViewVisibility(R.id.widget_refresh, anyLive ? View.VISIBLE : View.GONE);

        AppWidgetManager.getInstance(context).updateAppWidget(ids, views);
    }

    /** Opens the app; with a row, on that pair (MainActivity hands the link to the page). */
    private static PendingIntent openApp(Context context, JSONObject row, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (row != null) {
            intent.setAction(Intent.ACTION_VIEW);
            intent.setData(
                new Uri.Builder()
                    .scheme("swapunits")
                    .authority("convert")
                    .appendQueryParameter("category", row.optString("category"))
                    .appendQueryParameter("from", row.optString("from"))
                    .appendQueryParameter("to", row.optString("to"))
                    .build()
            );
        }
        return PendingIntent.getActivity(context, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent refresh(Context context) {
        Intent intent = new Intent(context, SwapUnitsWidget.class).setAction(ACTION_REFRESH);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /**
     * A rate as the app shows one: up to four decimals from 1 up, four significant digits below 1
     * (a bitcoin per dollar is 0.00002279). Decimal-comma languages group thousands with a space,
     * never a dot, as on the website.
     */
    static String formatNumber(double value, Locale locale, boolean decimalComma) {
        double abs = Math.abs(value);
        DecimalFormat format = (DecimalFormat) NumberFormat.getNumberInstance(locale);
        DecimalFormatSymbols symbols = format.getDecimalFormatSymbols();
        if (decimalComma) {
            symbols.setDecimalSeparator(',');
            symbols.setGroupingSeparator(' ');
        }
        format.setDecimalFormatSymbols(symbols);
        format.setGroupingUsed(abs >= 10000 || !decimalComma);
        if (abs >= 1 || abs == 0) {
            format.setMaximumFractionDigits(4);
            return format.format(value);
        }
        BigDecimal rounded = new BigDecimal(value).round(new MathContext(4));
        format.setMaximumFractionDigits(Math.max(0, rounded.scale()));
        return format.format(rounded.doubleValue());
    }

    private static String formatRateDate(String isoDate, Locale locale) {
        if (isoDate == null || isoDate.isEmpty()) return null;
        try {
            SimpleDateFormat parser = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            parser.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date date = parser.parse(isoDate);
            DateFormat format = DateFormat.getDateInstance(DateFormat.MEDIUM, locale);
            format.setTimeZone(TimeZone.getTimeZone("UTC"));
            return format.format(date);
        } catch (Exception error) {
            return isoDate;
        }
    }

    static JSONObject readJson(Context context, String key) {
        String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(key, null);
        if (raw == null) return null;
        try {
            return new JSONObject(raw);
        } catch (Exception error) {
            return null;
        }
    }
}
