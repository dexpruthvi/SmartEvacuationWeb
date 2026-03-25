package com.smartevac.web.dto;

import java.util.List;

public class SolveResponse {
    public boolean found;
    public int steps;
    public int fireCellsOnPath;
    public List<int[]> path; // each element is [row, col]
    public String message;
}

