package io.github.kks2003.ep128web;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTimestamp;
import android.media.AudioTrack;
import android.os.SystemClock;

import java.util.Locale;

/**
 * The emulator's sound straight to Android's low latency output: the browser's
 * own (Web Audio) asks for it 80 ms at a time on the RG476H and is late by 160 ms
 * more. Needs Android 12 (start threshold); before that the page's output stays.
 */
final class SoundOut {
    private static final int FADE = 128;
    private final Context context;
    private AudioTrack track;
    private SoundPacer pacer;
    private int rate;
    private long written;
    private int delay = -1;          // measured, ms
    private long delayAt;

    SoundOut(Context context) { this.context = context; }

    synchronized boolean open(int sampleRate) {
        close();
        if (android.os.Build.VERSION.SDK_INT < 31) return false;
        try {
            rate = sampleRate;
            AudioFormat f = new AudioFormat.Builder().setSampleRate(rate)
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_STEREO).build();
            int min = AudioTrack.getMinBufferSize(rate, AudioFormat.CHANNEL_OUT_STEREO, AudioFormat.ENCODING_PCM_16BIT);
            track = new AudioTrack.Builder().setAudioFormat(f)
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                    .setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .setBufferSizeInBytes(Math.max(min, rate * 4 * 4 / 10)).build();   // room only, not delay
            track.setStartThresholdInFrames(rate / 100);
            track.play();
            pacer = new SoundPacer(rate);
            written = 0;
            return true;
        } catch (RuntimeException e) {
            close();
            return false;
        }
    }

    synchronized void close() {
        if (track != null) track.release();
        track = null;
    }

    /**
     * Interleaved 16-bit little endian stereo. Returns how far the waiting sound
     * is from the wanted level (frames), or Integer.MIN_VALUE if the output is lost.
     */
    synchronized int write(byte[] pcm) {
        if (track == null) return Integer.MIN_VALUE;
        int frames = pcm.length / 4;
        int level = (int) (written - (track.getPlaybackHeadPosition() & 0xffffffffL));
        long now = SystemClock.elapsedRealtime();
        pacer.next(level, frames, now);
        if (pacer.silence > 0) put(new byte[pacer.silence * 4], 0);
        int d = pacer.drop;
        if (d > 0) {                 // cross-fade over the part left out
            int n = Math.min(FADE, frames - d);
            for (int i = 0; i < n * 2; i++) {
                int a = i / 2, from = i * 2, to = (d * 2 + i) * 2;
                int s = (sample(pcm, from) * (n - a) + sample(pcm, to) * a) / n;
                pcm[to] = (byte) s;
                pcm[to + 1] = (byte) (s >> 8);
            }
        }
        if (!put(pcm, d * 4)) {
            close();
            return Integer.MIN_VALUE;
        }
        if (now - delayAt > 500) {
            delayAt = now;
            AudioTimestamp t = new AudioTimestamp();
            delay = track.getTimestamp(t) ? (int) ((written - t.framePosition) * 1000 / rate
                    - (System.nanoTime() - t.nanoTime) / 1000000) : -1;
        }
        return pacer.error();
    }

    private static int sample(byte[] b, int i) { return (b[i] & 255) | b[i + 1] << 8; }

    private boolean put(byte[] b, int from) {
        int n = track.write(b, from, b.length - from, AudioTrack.WRITE_NON_BLOCKING);
        if (n > 0) written += n / 4;
        return n >= 0;
    }

    synchronized String info() {
        if (track == null) return "";
        AudioDeviceInfo d = track.getRoutedDevice();
        int type = d == null ? 0 : d.getType();
        String out = type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER ? Texts.t("hangszóró")
                : type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || type == AudioDeviceInfo.TYPE_BLE_HEADSET ? "Bluetooth"
                : type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || type == AudioDeviceInfo.TYPE_WIRED_HEADSET ? Texts.t("fülhallgató")
                : Texts.t("kimenet") + " " + type;
        String burst = context.getSystemService(AudioManager.class).getProperty(AudioManager.PROPERTY_OUTPUT_FRAMES_PER_BUFFER);
        return String.format(Locale.ROOT, Texts.t("közvetlen%s, %s, teljes késés %s ms, tartalék %d ms, adag %s, %d Hz, kifogyott %d×, eldobott %d×"),
                track.getPerformanceMode() == AudioTrack.PERFORMANCE_MODE_LOW_LATENCY ? Texts.t(" (gyors)") : Texts.t(" (nem gyors)"), out,
                delay < 0 ? "?" : String.valueOf(delay), pacer.marginFrames() * 1000 / rate, burst, rate, pacer.empties, pacer.drops);
    }
}
