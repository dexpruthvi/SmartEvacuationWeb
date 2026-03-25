package com.smartevac.algorithms;

import com.smartevac.model.Grid;
import com.smartevac.model.Node;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

public class BFS {
    // Time Complexity: O(R*C)
    public static List<Node> findPath(Grid grid, int startR, int startC, int exitR, int exitC) {
        boolean[][] visited = new boolean[grid.rows()][grid.cols()];
        Node[][] parent = new Node[grid.rows()][grid.cols()];

        Deque<Node> q = new ArrayDeque<>();
        q.add(new Node(startR, startC));
        visited[startR][startC] = true;

        while (!q.isEmpty()) {
            Node cur = q.removeFirst();
            if (cur.row == exitR && cur.col == exitC) {
                return reconstruct(cur, parent);
            }

            for (int[] nb : grid.neighbors4(cur.row, cur.col)) {
                int nr = nb[0];
                int nc = nb[1];
                if (!visited[nr][nc]) {
                    visited[nr][nc] = true;
                    parent[nr][nc] = cur;
                    q.addLast(new Node(nr, nc));
                }
            }
        }
        return null;
    }

    private static List<Node> reconstruct(Node end, Node[][] parent) {
        List<Node> path = new ArrayList<>();
        Node cur = end;
        while (cur != null) {
            path.add(cur);
            Node p = parent[cur.row][cur.col];
            cur.parent = p;
            cur = p;
        }
        reverseInPlace(path);
        return path;
    }

    private static void reverseInPlace(List<Node> list) {
        int i = 0, j = list.size() - 1;
        while (i < j) {
            Node tmp = list.get(i);
            list.set(i, list.get(j));
            list.set(j, tmp);
            i++;
            j--;
        }
    }
}

