package com.dshare.app;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** Zero-dependency QR Code SVG generator (Byte mode, EC Level L, Versions 1-10). */
public final class QrSvg {
    private static final int[] GF_EXP = new int[512];
    private static final int[] GF_LOG = new int[256];

    static {
        int x = 1;
        for (int i = 0; i < 255; i++) {
            GF_EXP[i] = x;
            GF_LOG[x] = i;
            x <<= 1;
            if ((x & 0x100) != 0) x ^= 0x11d;
        }
        for (int i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
    }

    private static final class Spec {
        final int version, totalData, ecPerBlock;
        final int[][] blockGroups;
        final int[] align;

        Spec(int version, int totalData, int ecPerBlock, int[][] blockGroups, int[] align) {
            this.version = version;
            this.totalData = totalData;
            this.ecPerBlock = ecPerBlock;
            this.blockGroups = blockGroups;
            this.align = align;
        }
    }

    private static final Spec[] SPECS_L = new Spec[] {
        null,
        new Spec(1, 19, 7, new int[][]{{1, 19}}, new int[]{}),
        new Spec(2, 34, 10, new int[][]{{1, 34}}, new int[]{6, 18}),
        new Spec(3, 55, 15, new int[][]{{1, 55}}, new int[]{6, 22}),
        new Spec(4, 80, 20, new int[][]{{1, 80}}, new int[]{6, 26}),
        new Spec(5, 108, 26, new int[][]{{1, 108}}, new int[]{6, 30}),
        new Spec(6, 136, 18, new int[][]{{2, 68}}, new int[]{6, 34}),
        new Spec(7, 156, 20, new int[][]{{2, 78}}, new int[]{6, 22, 38}),
        new Spec(8, 194, 24, new int[][]{{2, 97}}, new int[]{6, 24, 42}),
        new Spec(9, 232, 30, new int[][]{{2, 116}}, new int[]{6, 26, 46}),
        new Spec(10, 274, 18, new int[][]{{2, 68}, {2, 69}}, new int[]{6, 28, 50}),
    };

    private QrSvg() {}

    private static int gfMul(int a, int b) {
        return (a == 0 || b == 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    private static int[] rsGenerator(int degree) {
        int[] poly = new int[]{1};
        for (int i = 0; i < degree; i++) {
            int[] next = new int[poly.length + 1];
            int root = GF_EXP[i];
            for (int j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], root);
            }
            poly = next;
        }
        return poly;
    }

    private static byte[] rsEncode(byte[] data, int ecCount) {
        int[] gen = rsGenerator(ecCount);
        int[] msg = new int[data.length + ecCount];
        for (int i = 0; i < data.length; i++) msg[i] = data[i] & 0xff;
        for (int i = 0; i < data.length; i++) {
            int factor = msg[i];
            if (factor != 0) {
                for (int j = 0; j < gen.length; j++) {
                    msg[i + j] ^= gfMul(gen[j], factor);
                }
            }
        }
        byte[] out = new byte[ecCount];
        for (int i = 0; i < ecCount; i++) out[i] = (byte) msg[data.length + i];
        return out;
    }

    private static Spec selectSpec(int byteLen) {
        for (int v = 1; v < SPECS_L.length; v++) {
            Spec s = SPECS_L[v];
            int countBits = v <= 9 ? 8 : 16;
            int cap = (s.totalData * 8 - (4 + countBits)) / 8;
            if (byteLen <= cap) return s;
        }
        throw new IllegalArgumentException("QR payload too large");
    }

    private static byte[] buildCodewords(byte[] input, Spec spec) {
        List<Integer> bits = new ArrayList<>();
        pushBits(bits, 0b0100, 4);
        pushBits(bits, input.length, spec.version <= 9 ? 8 : 16);
        for (byte b : input) pushBits(bits, b & 0xff, 8);

        int totalBits = spec.totalData * 8;
        int term = Math.min(4, totalBits - bits.size());
        pushBits(bits, 0, term);
        while ((bits.size() & 7) != 0) bits.add(0);

        byte[] data = new byte[spec.totalData];
        int dataLen = bits.size() / 8;
        for (int i = 0; i < dataLen; i++) {
            int v = 0;
            for (int j = 0; j < 8; j++) v = (v << 1) | bits.get(i * 8 + j);
            data[i] = (byte) v;
        }
        int[] pads = new int[]{0xec, 0x11};
        for (int i = dataLen; i < spec.totalData; i++) {
            data[i] = (byte) pads[(i - dataLen) & 1];
        }

        List<byte[]> dataBlocks = new ArrayList<>();
        List<byte[]> ecBlocks = new ArrayList<>();
        int off = 0;
        for (int[] group : spec.blockGroups) {
            for (int i = 0; i < group[0]; i++) {
                byte[] block = new byte[group[1]];
                System.arraycopy(data, off, block, 0, group[1]);
                off += group[1];
                dataBlocks.add(block);
                ecBlocks.add(rsEncode(block, spec.ecPerBlock));
            }
        }

        int maxData = 0;
        for (byte[] b : dataBlocks) if (b.length > maxData) maxData = b.length;
        List<Byte> out = new ArrayList<>();
        for (int i = 0; i < maxData; i++) {
            for (byte[] b : dataBlocks) if (i < b.length) out.add(b[i]);
        }
        for (int i = 0; i < spec.ecPerBlock; i++) {
            for (byte[] b : ecBlocks) out.add(b[i]);
        }
        byte[] result = new byte[out.size()];
        for (int i = 0; i < out.size(); i++) result[i] = out.get(i);
        return result;
    }

    private static void pushBits(List<Integer> bits, int val, int len) {
        for (int i = len - 1; i >= 0; i--) bits.add((val >>> i) & 1);
    }

    private static int bch(int value, int dataBits, int poly, int deg) {
        int rem = value << deg;
        for (int i = dataBits + deg - 1; i >= deg; i--) {
            if (((rem >>> i) & 1) != 0) rem ^= poly << (i - deg);
        }
        return (value << deg) | rem;
    }

    private static void placeFinder(byte[][] mod, boolean[][] res, int top, int left) {
        int s = mod.length;
        for (int r = -1; r <= 7; r++) {
            for (int c = -1; c <= 7; c++) {
                int rr = top + r, cc = left + c;
                if (rr < 0 || cc < 0 || rr >= s || cc >= s) continue;
                boolean inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
                boolean border = r == 0 || r == 6 || c == 0 || c == 6;
                boolean center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
                mod[rr][cc] = (byte) (inOuter && (border || center) ? 1 : 0);
                res[rr][cc] = true;
            }
        }
    }

    private static void placeAlign(byte[][] mod, boolean[][] res, int row, int col) {
        for (int r = -2; r <= 2; r++) {
            for (int c = -2; c <= 2; c++) {
                int d = Math.max(Math.abs(r), Math.abs(c));
                mod[row + r][col + c] = (byte) (d != 1 ? 1 : 0);
                res[row + r][col + c] = true;
            }
        }
    }

    private static boolean maskAt(int mask, int r, int c) {
        switch (mask) {
            case 0: return ((r + c) & 1) == 0;
            case 1: return (r & 1) == 0;
            case 2: return (c % 3) == 0;
            case 3: return ((r + c) % 3) == 0;
            case 4: return ((r / 2 + c / 3) & 1) == 0;
            case 5: return ((r * c) % 2 + (r * c) % 3) == 0;
            case 6: return (((r * c) % 2 + (r * c) % 3) & 1) == 0;
            default: return (((r + c) % 2 + (r * c) % 3) & 1) == 0;
        }
    }

    private static void placeFormat(byte[][] mod, int mask) {
        int s = mod.length;
        int bits = bch((0b01 << 3) | mask, 5, 0x537, 10) ^ 0x5412;
        for (int i = 0; i < 15; i++) {
            byte bit = (byte) ((bits >>> i) & 1);
            if (i < 6) mod[i][8] = bit;
            else if (i < 8) mod[i + 1][8] = bit;
            else mod[s - 15 + i][8] = bit;

            if (i < 8) mod[8][s - 1 - i] = bit;
            else if (i < 9) mod[8][15 - i] = bit;
            else mod[8][14 - i] = bit;
        }
    }

    private static void placeVersion(byte[][] mod, int version) {
        if (version < 7) return;
        int s = mod.length;
        int bits = bch(version, 6, 0x1f25, 12);
        for (int i = 0; i < 18; i++) {
            byte bit = (byte) ((bits >>> i) & 1);
            int a = i / 3, b = i % 3;
            mod[a][s - 11 + b] = bit;
            mod[s - 11 + b][a] = bit;
        }
    }

    private static int penalty(byte[][] mod) {
        int s = mod.length, score = 0;
        for (int r = 0; r < s; r++) {
            int run = 1;
            for (int c = 1; c < s; c++) {
                if (mod[r][c] == mod[r][c - 1]) run++;
                else { if (run >= 5) score += 3 + (run - 5); run = 1; }
            }
            if (run >= 5) score += 3 + (run - 5);
        }
        for (int c = 0; c < s; c++) {
            int run = 1;
            for (int r = 1; r < s; r++) {
                if (mod[r][c] == mod[r - 1][c]) run++;
                else { if (run >= 5) score += 3 + (run - 5); run = 1; }
            }
            if (run >= 5) score += 3 + (run - 5);
        }
        int dark = 0;
        for (int r = 0; r < s; r++) {
            for (int c = 0; c < s; c++) dark += mod[r][c];
        }
        score += (int) (Math.abs((dark * 100.0) / (s * s) - 50.0) / 5.0) * 10;
        return score;
    }

    public static String toSvg(String text) {
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        Spec spec = selectSpec(bytes.length);
        int s = 17 + spec.version * 4;
        byte[][] base = new byte[s][s];
        boolean[][] res = new boolean[s][s];

        placeFinder(base, res, 0, 0);
        placeFinder(base, res, 0, s - 7);
        placeFinder(base, res, s - 7, 0);
        for (int i = 8; i < s - 8; i++) {
            byte dark = (byte) ((i & 1) == 0 ? 1 : 0);
            base[6][i] = dark; res[6][i] = true;
            base[i][6] = dark; res[i][6] = true;
        }
        for (int r : spec.align) {
            for (int c : spec.align) {
                if ((r <= 8 && c <= 8) || (r <= 8 && c >= s - 9) || (r >= s - 9 && c <= 8)) continue;
                placeAlign(base, res, r, c);
            }
        }
        base[4 * spec.version + 9][8] = 1; res[4 * spec.version + 9][8] = true;
        for (int i = 0; i < 9; i++) if (i != 6) { res[8][i] = true; res[i][8] = true; }
        for (int i = 0; i < 8; i++) { res[8][s - 1 - i] = true; res[s - 1 - i][8] = true; }
        if (spec.version >= 7) {
            for (int r = 0; r < 6; r++) for (int c = 0; c < 3; c++) {
                res[r][s - 11 + c] = true;
                res[s - 11 + c][r] = true;
            }
        }

        byte[] cw = buildCodewords(bytes, spec);
        int bitIdx = 0, totalBits = cw.length * 8;
        boolean up = true;
        for (int col = s - 1; col > 0; col -= 2) {
            if (col == 6) col--;
            for (int i = 0; i < s; i++) {
                int r = up ? s - 1 - i : i;
                for (int dc = 0; dc < 2; dc++) {
                    int c = col - dc;
                    if (res[r][c]) continue;
                    byte bit = 0;
                    if (bitIdx < totalBits) {
                        bit = (byte) ((cw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1);
                        bitIdx++;
                    }
                    base[r][c] = bit;
                }
            }
            up = !up;
        }

        byte[][] best = null;
        int bestScore = Integer.MAX_VALUE;
        for (int mask = 0; mask < 8; mask++) {
            byte[][] cand = new byte[s][s];
            for (int r = 0; r < s; r++) {
                for (int c = 0; c < s; c++) {
                    cand[r][c] = res[r][c] ? base[r][c] : (byte) (base[r][c] ^ (maskAt(mask, r, c) ? 1 : 0));
                }
            }
            placeFormat(cand, mask);
            placeVersion(cand, spec.version);
            int sc = penalty(cand);
            if (sc < bestScore) { bestScore = sc; best = cand; }
        }

        int margin = 4;
        int view = s + margin * 2;
        StringBuilder sb = new StringBuilder(view * 12);
        sb.append("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 ").append(view).append(' ').append(view)
          .append("\" shape-rendering=\"crispEdges\" role=\"img\" aria-label=\"QR code\">")
          .append("<rect width=\"").append(view).append("\" height=\"").append(view).append("\" fill=\"#ffffff\"/>")
          .append("<path d=\"");
        for (int r = 0; r < s; r++) {
            for (int c = 0; c < s; c++) {
                if (best[r][c] == 1) {
                    sb.append('M').append(c + margin).append(',').append(r + margin).append("h1v1h-1z");
                }
            }
        }
        sb.append("\" fill=\"#111827\"/></svg>");
        return sb.toString();
    }
}
