package io.github.kks2003.ep128web;

/**
 * Decides how much sound waits in the output buffer. The device takes the sound
 * in portions (up to 80 ms on the RG476H) and the emulator makes it in portions
 * too, so the level jumps; what counts is its lowest point in the last second:
 * that much is delay for nothing. It is held at a small margin, which grows only
 * when the buffer keeps running empty. All values are in frames.
 */
final class SoundPacer {
    private final int rate;
    private int margin, pad;
    private int low = Integer.MAX_VALUE, lowBefore = Integer.MAX_VALUE;   // lowest levels: this and the last half second
    private long halfStart, lastWrite = Long.MIN_VALUE / 2, lastEmpty = Long.MIN_VALUE / 2;
    int empties, drops;

    /** The answer of next(): silence to add before the sound, frames to leave out of it. */
    int silence, drop;

    SoundPacer(int rate) {
        this.rate = rate;
        margin = ms(8);
        pad = ms(20);
    }

    private int ms(int n) { return rate * n / 1000; }

    /** Before frames of new sound are written: level is what still waits, now in ms. */
    void next(int level, int frames, long now) {
        silence = drop = 0;
        boolean gap = now - lastWrite > 150;      // paused, loading: not a slow machine
        lastWrite = now;
        if (level <= 0) {
            if (!gap) {
                empties++;
                if (now - lastEmpty < 10000) {
                    margin = Math.min(margin + ms(4), ms(50));
                    pad = Math.min(pad + ms(10), ms(120));
                }
                lastEmpty = now;
            }
            silence = pad;
            low = lowBefore = Integer.MAX_VALUE;
            halfStart = now;
            return;
        }
        low = Math.min(low, level);
        if (now - halfStart < 500) return;
        halfStart = now;
        int min = Math.min(low, lowBefore);
        if (lowBefore != Integer.MAX_VALUE && min > margin + ms(20)) {
            drop = Math.min(min - margin, frames * 3 / 4);
            drops++;
            min -= drop;
            low -= drop;
        }
        lowBefore = low;
        low = Integer.MAX_VALUE;
    }

    /** How far the lowest level is from the wanted one (for the emulator's fine speed control). */
    int error() {
        int min = Math.min(low, lowBefore);
        return min == Integer.MAX_VALUE ? 0 : min - margin;
    }

    int marginFrames() { return margin; }
}
