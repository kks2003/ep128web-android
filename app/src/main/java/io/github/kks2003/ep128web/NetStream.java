package io.github.kks2003.ep128web;

import android.util.Log;

import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;

import javax.net.ssl.HttpsURLConnection;

/**
 * A file of the catalogue's server, asked for at the first read: the WebView
 * reads each answer on a thread of its own, so a slow server holds up nothing
 * else. Not the WebView's own network: Android 13's does not accept the
 * certificate added in res/xml/network.xml. A file the server does not have is
 * empty; without a network reading fails.
 */
final class NetStream extends FilterInputStream {
    private final String url;
    private HttpsURLConnection link;

    NetStream(String url) {
        super(null);
        this.url = url;
    }

    private synchronized InputStream open() throws IOException {
        if (in != null) return in;
        try {
            link = (HttpsURLConnection) new URL(url).openConnection();
            link.setInstanceFollowRedirects(false);
            link.setConnectTimeout(15000);
            link.setReadTimeout(20000);
            in = link.getResponseCode() == 200 ? link.getInputStream() : new ByteArrayInputStream(new byte[0]);
            return in;
        } catch (IOException e) {
            Log.w("Ep128web", url + ": " + e);
            throw e;
        }
    }

    @Override public int read() throws IOException { return open().read(); }
    @Override public int read(byte[] b, int off, int len) throws IOException { return open().read(b, off, len); }
    @Override public long skip(long n) throws IOException { return n <= 0 ? 0 : open().skip(n); }
    @Override public int available() { return 0; }
    @Override public boolean markSupported() { return false; }

    @Override
    public synchronized void close() throws IOException {
        if (in != null) in.close();
        if (link != null) link.disconnect();
    }
}
