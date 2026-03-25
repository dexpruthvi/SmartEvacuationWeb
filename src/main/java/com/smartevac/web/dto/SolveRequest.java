package com.smartevac.web.dto;

public class SolveRequest {
    public int[][] grid;
    public int startRow;
    public int startCol;
    public int exitRow;
    public int exitCol;

    // A* tuning (used only when algo = "ASTAR")
    public int fireCost = 10;
    public int proximityMaxDist = 2;
    public int proximityBaseCost = 3;

    // "BFS" | "DFS" | "ASTAR"
    public String algo;
}

