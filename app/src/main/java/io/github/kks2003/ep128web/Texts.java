package io.github.kks2003.ep128web;

import org.json.JSONObject;

/** The texts of the Java side in the page's language; the table is assets/web/app/strings.js. */
final class Texts {
    private static volatile JSONObject table = new JSONObject();

    private Texts() { }

    static void set(JSONObject t) { table = t; }

    /** The translation of a Hungarian text; before the page has loaded, the text itself. */
    static String t(String s) { return table.optString(s, s); }
}
