package com.akilli.kumanda;

import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Çok küçük bir protobuf kodlayıcı/çözücü (Android TV Remote v2 için yeterli). */
final class Proto {
    private Proto() {}

    static final class W {
        private final ByteArrayOutputStream b = new ByteArrayOutputStream();

        W num(int field, long v) { tag(field, 0); raw(v); return this; }
        W bytes(int field, byte[] d) { tag(field, 2); raw(d.length); b.write(d, 0, d.length); return this; }
        W str(int field, String s) { return bytes(field, s.getBytes(Util.UTF8)); }
        W msg(int field, W m) { return bytes(field, m.toBytes()); }

        private void tag(int f, int wt) { raw(((long) f << 3) | wt); }
        private void raw(long v) {
            while ((v & ~0x7FL) != 0) { b.write((int) ((v & 0x7F) | 0x80)); v >>>= 7; }
            b.write((int) v);
        }
        byte[] toBytes() { return b.toByteArray(); }
        byte[] delimited() {
            byte[] d = toBytes();
            W w = new W();
            w.raw(d.length);
            w.b.write(d, 0, d.length);
            return w.toBytes();
        }
    }

    /** Ayrıştırılmış mesaj: alan numarası -> değerler (Long veya byte[]) */
    static final class M {
        final Map<Integer, List<Object>> f = new HashMap<Integer, List<Object>>();

        boolean has(int n) { return f.containsKey(n); }
        long num(int n, long def) {
            List<Object> l = f.get(n);
            if (l == null) return def;
            Object o = l.get(0);
            return o instanceof Long ? (Long) o : def;
        }
        int i(int n) { return (int) num(n, 0); }
        byte[] bytes(int n) {
            List<Object> l = f.get(n);
            if (l == null) return null;
            Object o = l.get(0);
            return o instanceof byte[] ? (byte[]) o : null;
        }
        String str(int n) { byte[] b = bytes(n); return b == null ? null : new String(b, Util.UTF8); }
        M msg(int n) { byte[] b = bytes(n); return b == null ? null : parse(b); }
    }

    static M parse(byte[] d) {
        M m = new M();
        int[] p = {0};
        while (p[0] < d.length) {
            long key = varint(d, p);
            int field = (int) (key >>> 3), wt = (int) (key & 7);
            Object v;
            if (wt == 0) v = varint(d, p);
            else if (wt == 2) {
                int len = (int) varint(d, p);
                byte[] x = new byte[len];
                System.arraycopy(d, p[0], x, 0, len);
                p[0] += len;
                v = x;
            } else if (wt == 5) { p[0] += 4; continue; }
            else if (wt == 1) { p[0] += 8; continue; }
            else break;
            List<Object> l = m.f.get(field);
            if (l == null) { l = new ArrayList<Object>(); m.f.put(field, l); }
            l.add(v);
        }
        return m;
    }

    private static long varint(byte[] d, int[] p) {
        long r = 0;
        int shift = 0;
        while (true) {
            int b = d[p[0]++] & 0xff;
            r |= (long) (b & 0x7f) << shift;
            if ((b & 0x80) == 0) return r;
            shift += 7;
        }
    }

    /** Akıştan uzunluk önekli bir mesaj okur */
    static byte[] readDelimited(InputStream in) throws Exception {
        long len = 0;
        int shift = 0;
        while (true) {
            int b = in.read();
            if (b < 0) throw new EOFException();
            len |= (long) (b & 0x7f) << shift;
            if ((b & 0x80) == 0) break;
            shift += 7;
        }
        byte[] out = new byte[(int) len];
        int off = 0;
        while (off < len) {
            int n = in.read(out, off, (int) len - off);
            if (n < 0) throw new EOFException();
            off += n;
        }
        return out;
    }
}
