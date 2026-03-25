package com.smartevac.model;

import java.util.ArrayList;
import java.util.List;

public class Grid {
    // 0 = free, 1 = wall, 2 = fire
    private final int[][] cells;

    public Grid(int[][] cells) {
        this.cells = copy(cells);
    }

    public int rows() {
        return cells.length;
    }

    public int cols() {
        return cells[0].length;
    }

    public boolean inBounds(int r, int c) {
        return r >= 0 && r < rows() && c >= 0 && c < cols();
    }

    public int getCell(int r, int c) {
        return cells[r][c];
    }

    public boolean isWall(int r, int c) {
        return cells[r][c] == 1;
    }

    public boolean isFire(int r, int c) {
        return cells[r][c] == 2;
    }

    public boolean isWalkable(int r, int c) {
        return inBounds(r, c) && !isWall(r, c);
    }

    public int manhattan(int r1, int c1, int r2, int c2) {
        return Math.abs(r1 - r2) + Math.abs(c1 - c2);
    }

    // Basic danger cost: fire cells are expensive.
    public int dangerCost(int r, int c, int fireCost) {
        if (isFire(r, c)) {
            return fireCost;
        }
        return 0;
    }

    // Proximity danger: cells near fire get extra cost (smoke/heat).
    public int proximityCost(int r, int c, int maxDist, int baseCost) {
        if (isWall(r, c) || isFire(r, c)) return 0;
        int d = distanceToNearestFire(r, c, maxDist);
        if (d == 0) return 0;
        if (d == 1) return baseCost * 3;
        if (d == 2) return baseCost * 2;
        return baseCost;
    }

    public int distanceToNearestFire(int r, int c, int maxDist) {
        int best = Integer.MAX_VALUE;
        for (int rr = 0; rr < rows(); rr++) {
            for (int cc = 0; cc < cols(); cc++) {
                if (!isFire(rr, cc)) continue;
                int d = manhattan(r, c, rr, cc);
                if (d < best) best = d;
            }
        }
        if (best <= maxDist) return best;
        return 0;
    }

    public List<int[]> neighbors4(int r, int c) {
        int[][] dirs = new int[][]{{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
        List<int[]> result = new ArrayList<>();
        for (int[] d : dirs) {
            int nr = r + d[0];
            int nc = c + d[1];
            if (isWalkable(nr, nc)) {
                result.add(new int[]{nr, nc});
            }
        }
        return result;
    }

    private static int[][] copy(int[][] src) {
        int[][] dst = new int[src.length][];
        for (int i = 0; i < src.length; i++) {
            dst[i] = new int[src[i].length];
            System.arraycopy(src[i], 0, dst[i], 0, src[i].length);
        }
        return dst;
    }
}

