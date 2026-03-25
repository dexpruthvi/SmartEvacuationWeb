package com.smartevac.model;

import java.util.Objects;

public class Node implements Comparable<Node> {
    public final int row;
    public final int col;

    public Node parent;

    public int gCost;
    public int hCost;
    public int fCost;

    public Node(int row, int col) {
        this.row = row;
        this.col = col;
    }

    public void updateFCost() {
        this.fCost = this.gCost + this.hCost;
    }

    @Override
    public int compareTo(Node other) {
        if (this.fCost != other.fCost) {
            return Integer.compare(this.fCost, other.fCost);
        }
        if (this.hCost != other.hCost) {
            return Integer.compare(this.hCost, other.hCost);
        }
        if (this.row != other.row) {
            return Integer.compare(this.row, other.row);
        }
        return Integer.compare(this.col, other.col);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Node node = (Node) o;
        return row == node.row && col == node.col;
    }

    @Override
    public int hashCode() {
        return Objects.hash(row, col);
    }
}

