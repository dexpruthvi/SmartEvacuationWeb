package com.smartevac.algorithms;

import com.smartevac.model.Grid;
import com.smartevac.model.Node;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Set;

public class AStar {
    // Time Complexity: O((R*C) log(R*C))
    //
    // f(n) = g(n) + h(n)
    // g(n) = path cost so far (includes danger cost)
    // h(n) = Manhattan distance to exit
    public static List<Node> findPath(Grid grid,
                                      int startR, int startC,
                                      int exitR, int exitC,
                                      int fireCost,
                                      int proximityMaxDist,
                                      int proximityBaseCost) {
        Node start = new Node(startR, startC);
        start.gCost = 0;
        start.hCost = grid.manhattan(startR, startC, exitR, exitC);
        start.updateFCost();

        PriorityQueue<Node> open = new PriorityQueue<>();
        open.add(start);

        Set<Node> closed = new HashSet<>();
        Map<String, Integer> bestG = new HashMap<>();
        bestG.put(key(startR, startC), 0);

        while (!open.isEmpty()) {
            Node cur = open.poll();
            if (cur.row == exitR && cur.col == exitC) {
                return reconstruct(cur);
            }

            if (closed.contains(cur)) continue;
            closed.add(cur);

            for (int[] nb : grid.neighbors4(cur.row, cur.col)) {
                int nr = nb[0];
                int nc = nb[1];
                if (!grid.isWalkable(nr, nc)) continue;

                Node next = new Node(nr, nc);
                if (closed.contains(next)) continue;

                int stepCost = 1;
                int danger = grid.dangerCost(nr, nc, fireCost)
                        + grid.proximityCost(nr, nc, proximityMaxDist, proximityBaseCost);
                int tentativeG = cur.gCost + stepCost + danger;

                String k = key(nr, nc);
                Integer knownBest = bestG.get(k);
                if (knownBest == null || tentativeG < knownBest) {
                    bestG.put(k, tentativeG);
                    next.parent = cur;
                    next.gCost = tentativeG;
                    next.hCost = grid.manhattan(nr, nc, exitR, exitC);
                    next.updateFCost();
                    open.add(next);
                }
            }
        }
        return null;
    }

    private static String key(int r, int c) {
        return r + "," + c;
    }

    private static List<Node> reconstruct(Node end) {
        List<Node> path = new ArrayList<>();
        Node cur = end;
        while (cur != null) {
            path.add(cur);
            cur = cur.parent;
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

