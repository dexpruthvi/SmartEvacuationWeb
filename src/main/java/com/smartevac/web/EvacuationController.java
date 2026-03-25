package com.smartevac.web;

import com.smartevac.algorithms.AStar;
import com.smartevac.algorithms.BFS;
import com.smartevac.algorithms.DFS;
import com.smartevac.model.Grid;
import com.smartevac.model.Node;
import com.smartevac.web.dto.SolveRequest;
import com.smartevac.web.dto.SolveResponse;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;

@RestController
public class EvacuationController {

    @PostMapping("/api/solve")
    public SolveResponse solve(@RequestBody SolveRequest req) {
        SolveResponse res = new SolveResponse();
        if (req == null || req.grid == null || req.grid.length == 0) {
            res.found = false;
            res.message = "Invalid request.";
            return res;
        }

        Grid grid = new Grid(req.grid);
        if (!grid.inBounds(req.startRow, req.startCol) || !grid.inBounds(req.exitRow, req.exitCol)) {
            res.found = false;
            res.message = "Start/Exit out of bounds.";
            return res;
        }
        if (!grid.isWalkable(req.startRow, req.startCol) || !grid.isWalkable(req.exitRow, req.exitCol)) {
            res.found = false;
            res.message = "Start/Exit is on a wall.";
            return res;
        }

        String algo = (req.algo == null) ? "" : req.algo.trim().toUpperCase();
        List<Node> path;
        if (algo.equals("BFS")) {
            path = BFS.findPath(grid, req.startRow, req.startCol, req.exitRow, req.exitCol);
        } else if (algo.equals("DFS")) {
            path = DFS.findPath(grid, req.startRow, req.startCol, req.exitRow, req.exitCol);
        } else if (algo.equals("ASTAR") || algo.equals("A*")) {
            path = AStar.findPath(
                    grid,
                    req.startRow, req.startCol,
                    req.exitRow, req.exitCol,
                    req.fireCost,
                    req.proximityMaxDist,
                    req.proximityBaseCost
            );
        } else {
            res.found = false;
            res.message = "Unknown algo. Use BFS, DFS, or ASTAR.";
            return res;
        }

        if (path == null) {
            res.found = false;
            res.message = "No path found.";
            return res;
        }

        res.found = true;
        res.steps = Math.max(0, path.size() - 1);
        res.path = toPairs(path);
        res.fireCellsOnPath = countFire(grid, path, req.startRow, req.startCol, req.exitRow, req.exitCol);
        res.message = "OK";
        return res;
    }

    private static List<int[]> toPairs(List<Node> path) {
        List<int[]> out = new ArrayList<>();
        for (Node n : path) {
            out.add(new int[]{n.row, n.col});
        }
        return out;
    }

    private static int countFire(Grid grid, List<Node> path, int sr, int sc, int er, int ec) {
        int count = 0;
        for (Node n : path) {
            if (n.row == sr && n.col == sc) continue;
            if (n.row == er && n.col == ec) continue;
            if (grid.isFire(n.row, n.col)) count++;
        }
        return count;
    }
}

