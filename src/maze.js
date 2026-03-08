// Cell types
const CellType = {
    EMPTY: 0,
    WALL: 1,
    START: 2,
    GOAL: 3
};

// Cell state for visualization
const CellState = {
    NONE: 0,
    VISITING: 1,
    VISITED: 2,
    PATH: 3
};

// Colors
const Colors = {
    WALL: '#1a1a1a',
    EMPTY: '#2d3748',
    START: '#4ade80',
    GOAL: '#ef4444',
    VISITING: '#3b82f6',
    VISITED: '#22d3ee',
    VISITED_GRADIENT: ['#22d3ee', '#0e7490'],
    PATH: '#fbbf24',
    GRID_LINE: '#1a2234'
};

class Maze {
    constructor(canvas, rows = 20, cols = 20) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.rows = rows;
        this.cols = cols;
        this.cellSize = 0;
        this.offsetX = 0;
        this.offsetY = 0;

        // Grid data
        this.grid = [];
        this.state = [];
        this.visitOrder = [];

        // Start and goal positions
        this.start = { row: 1, col: 1 };
        this.goal = { row: rows - 2, col: cols - 2 };

        this.init();
    }

    init() {
        this.grid = Array(this.rows).fill(null).map(() =>
            Array(this.cols).fill(CellType.EMPTY)
        );
        this.resetState();

        // Set start and goal
        this.grid[this.start.row][this.start.col] = CellType.START;
        this.grid[this.goal.row][this.goal.col] = CellType.GOAL;
    }

    resetState() {
        this.state = Array(this.rows).fill(null).map(() =>
            Array(this.cols).fill(CellState.NONE)
        );
        this.visitOrder = [];
    }

    resize(width, height) {
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = width * dpr;
        this.canvas.height = height * dpr;
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';
        this.ctx.scale(dpr, dpr);

        // Calculate cell size to fit grid
        const cellW = (width - 2) / this.cols;
        const cellH = (height - 2) / this.rows;
        this.cellSize = Math.floor(Math.min(cellW, cellH));

        // Center the grid
        this.offsetX = Math.floor((width - this.cellSize * this.cols) / 2);
        this.offsetY = Math.floor((height - this.cellSize * this.rows) / 2);

        this.draw();
    }

    // Convert pixel coordinates to grid position
    pixelToGrid(x, y) {
        const col = Math.floor((x - this.offsetX) / this.cellSize);
        const row = Math.floor((y - this.offsetY) / this.cellSize);

        if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
            return { row, col };
        }
        return null;
    }

    // Toggle wall at position
    toggleWall(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return false;

        const cell = this.grid[row][col];
        if (cell === CellType.START || cell === CellType.GOAL) return false;

        this.grid[row][col] = cell === CellType.WALL ? CellType.EMPTY : CellType.WALL;
        return true;
    }

    // Set wall at position
    setWall(row, col, isWall) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return false;

        const cell = this.grid[row][col];
        if (cell === CellType.START || cell === CellType.GOAL) return false;

        this.grid[row][col] = isWall ? CellType.WALL : CellType.EMPTY;
        return true;
    }

    // Mark cell as visiting (currently being explored)
    setVisiting(row, col) {
        if (this.grid[row][col] !== CellType.START && this.grid[row][col] !== CellType.GOAL) {
            this.state[row][col] = CellState.VISITING;
        }
    }

    // Mark cell as visited
    setVisited(row, col) {
        if (this.grid[row][col] !== CellType.START && this.grid[row][col] !== CellType.GOAL) {
            this.state[row][col] = CellState.VISITED;
            this.visitOrder.push({ row, col });
        }
    }

    // Mark path
    setPath(path) {
        for (const { row, col } of path) {
            if (this.grid[row][col] !== CellType.START && this.grid[row][col] !== CellType.GOAL) {
                this.state[row][col] = CellState.PATH;
            }
        }
    }

    // Get neighbors (4-directional)
    getNeighbors(row, col) {
        const neighbors = [];
        const directions = [
            [-1, 0], [1, 0], [0, -1], [0, 1]
        ];

        for (const [dr, dc] of directions) {
            const nr = row + dr;
            const nc = col + dc;

            if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
                if (this.grid[nr][nc] !== CellType.WALL) {
                    neighbors.push({ row: nr, col: nc });
                }
            }
        }

        return neighbors;
    }

    // Check if position is goal
    isGoal(row, col) {
        return row === this.goal.row && col === this.goal.col;
    }

    // Get visited count
    getVisitedCount() {
        return this.visitOrder.length;
    }

    // Copy grid from another maze
    copyGrid(otherMaze) {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                this.grid[r][c] = otherMaze.grid[r][c];
            }
        }
        this.start = { ...otherMaze.start };
        this.goal = { ...otherMaze.goal };
    }

    // Clear all walls
    clearWalls() {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.grid[r][c] === CellType.WALL) {
                    this.grid[r][c] = CellType.EMPTY;
                }
            }
        }
    }

    // Generate random walls
    generateRandom(density = 0.3) {
        this.clearWalls();

        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.grid[r][c] === CellType.EMPTY && Math.random() < density) {
                    this.grid[r][c] = CellType.WALL;
                }
            }
        }
    }

    // Generate maze using randomized DFS (guaranteed solvable)
    generateMaze() {
        // Fill with walls
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.grid[r][c] !== CellType.START && this.grid[r][c] !== CellType.GOAL) {
                    this.grid[r][c] = CellType.WALL;
                }
            }
        }

        // Carve passages using randomized DFS
        const visited = new Set();
        const stack = [{ row: this.start.row, col: this.start.col }];
        visited.add(`${this.start.row},${this.start.col}`);

        // Carve starting position
        this.grid[this.start.row][this.start.col] = CellType.START;

        while (stack.length > 0) {
            const current = stack[stack.length - 1];
            const neighbors = this.getUnvisitedNeighbors(current.row, current.col, visited);

            if (neighbors.length === 0) {
                stack.pop();
            } else {
                // Pick random neighbor
                const next = neighbors[Math.floor(Math.random() * neighbors.length)];

                // Carve passage to neighbor (remove wall between)
                const midRow = current.row + (next.row - current.row) / 2;
                const midCol = current.col + (next.col - current.col) / 2;

                if (this.grid[midRow][midCol] !== CellType.START &&
                    this.grid[midRow][midCol] !== CellType.GOAL) {
                    this.grid[midRow][midCol] = CellType.EMPTY;
                }
                if (this.grid[next.row][next.col] !== CellType.START &&
                    this.grid[next.row][next.col] !== CellType.GOAL) {
                    this.grid[next.row][next.col] = CellType.EMPTY;
                }

                visited.add(`${next.row},${next.col}`);
                stack.push(next);
            }
        }

        // Ensure goal is reachable - carve path if needed
        this.grid[this.goal.row][this.goal.col] = CellType.GOAL;
        this.ensureGoalReachable();
    }

    // Get unvisited neighbors 2 cells away (for maze generation)
    getUnvisitedNeighbors(row, col, visited) {
        const neighbors = [];
        const directions = [[-2, 0], [2, 0], [0, -2], [0, 2]];

        for (const [dr, dc] of directions) {
            const nr = row + dr;
            const nc = col + dc;

            if (nr > 0 && nr < this.rows - 1 && nc > 0 && nc < this.cols - 1) {
                if (!visited.has(`${nr},${nc}`)) {
                    neighbors.push({ row: nr, col: nc });
                }
            }
        }

        return neighbors;
    }

    // Ensure there's a path to the goal
    ensureGoalReachable() {
        // BFS to check if goal is reachable
        const visited = new Set();
        const queue = [{ row: this.start.row, col: this.start.col }];
        visited.add(`${this.start.row},${this.start.col}`);

        while (queue.length > 0) {
            const current = queue.shift();

            if (current.row === this.goal.row && current.col === this.goal.col) {
                return; // Goal is reachable
            }

            for (const neighbor of this.getNeighbors(current.row, current.col)) {
                const key = `${neighbor.row},${neighbor.col}`;
                if (!visited.has(key)) {
                    visited.add(key);
                    queue.push(neighbor);
                }
            }
        }

        // Goal not reachable - carve a path
        this.carvePathToGoal();
    }

    // Carve a simple path from start toward goal
    carvePathToGoal() {
        let row = this.start.row;
        let col = this.start.col;

        while (row !== this.goal.row || col !== this.goal.col) {
            // Move toward goal
            if (row < this.goal.row) {
                row++;
            } else if (row > this.goal.row) {
                row--;
            } else if (col < this.goal.col) {
                col++;
            } else if (col > this.goal.col) {
                col--;
            }

            if (this.grid[row][col] !== CellType.START &&
                this.grid[row][col] !== CellType.GOAL) {
                this.grid[row][col] = CellType.EMPTY;
            }
        }
    }

    // Draw the maze
    draw() {
        const ctx = this.ctx;
        const cs = this.cellSize;

        // Clear canvas
        ctx.fillStyle = Colors.GRID_LINE;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw cells
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const x = this.offsetX + c * cs;
                const y = this.offsetY + r * cs;

                // Determine cell color
                let color = Colors.EMPTY;
                const cellType = this.grid[r][c];
                const cellState = this.state[r][c];

                if (cellType === CellType.WALL) {
                    color = Colors.WALL;
                } else if (cellType === CellType.START) {
                    color = Colors.START;
                } else if (cellType === CellType.GOAL) {
                    color = Colors.GOAL;
                } else if (cellState === CellState.PATH) {
                    color = Colors.PATH;
                } else if (cellState === CellState.VISITING) {
                    color = Colors.VISITING;
                } else if (cellState === CellState.VISITED) {
                    // Gradient based on visit order
                    const idx = this.visitOrder.findIndex(
                        p => p.row === r && p.col === c
                    );
                    const t = this.visitOrder.length > 1
                        ? idx / (this.visitOrder.length - 1)
                        : 0;
                    color = this.lerpColor(
                        Colors.VISITED_GRADIENT[0],
                        Colors.VISITED_GRADIENT[1],
                        t
                    );
                }

                ctx.fillStyle = color;
                ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
            }
        }
    }

    // Linear interpolation for colors
    lerpColor(color1, color2, t) {
        const c1 = this.hexToRgb(color1);
        const c2 = this.hexToRgb(color2);

        const r = Math.round(c1.r + (c2.r - c1.r) * t);
        const g = Math.round(c1.g + (c2.g - c1.g) * t);
        const b = Math.round(c1.b + (c2.b - c1.b) * t);

        return `rgb(${r}, ${g}, ${b})`;
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 0, g: 0, b: 0 };
    }
}
