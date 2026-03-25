package com.smartevac.algorithms;

import com.smartevac.model.Grid;
import com.smartevac.model.Node;

import java.util.ArrayList;
import java.util.List;

public class DFS {
    // Time Complexity: O(R*C) with visited
    public static List<Node> findPath(Grid grid, int startR, int startC, int exitR, int exitC) {
        boolean[][] visited = new boolean[grid.rows()][grid.cols()];
        List<Node> path = new ArrayList<>();

        boolean found = dfs(grid, startR, startC, exitR, exitC, visited, path);
        if (!found) return null;

        for (int i = 0; i < path.size(); i++) {
            path.get(i).parent = (i == 0) ? null : path.get(i - 1);
        }
        return path;
    }

    private static boolean dfs(Grid grid,
                               int r, int c,
                               int exitR, int exitC,
                               boolean[][] visited,
                               List<Node> path) {
        if (!grid.isWalkable(r, c) || visited[r][c]) return false;

        visited[r][c] = true;
        path.add(new Node(r, c));

        if (r == exitR && c == exitC) return true;

        // Deterministic exploration order (non-optimal by nature)
        int[][] dirs = new int[][]{{0, 1}, {1, 0}, {0, -1}, {-1, 0}}; // Right, Down, Left, Up

        for (int[] d : dirs) {
            int nr = r + d[0];
            int nc = c + d[1];
            if (grid.inBounds(nr, nc) && dfs(grid, nr, nc, exitR, exitC, visited, path)) {
                return true;
            }
        }

        path.remove(path.size() - 1);
        return false;
    }
}

