// Pathfinding algorithms using generators for step-by-step visualization

// Helper: Create key from position
function posKey(row, col) {
    return `${row},${col}`;
}

// Helper: Reconstruct path from cameFrom map
function reconstructPath(cameFrom, current) {
    const path = [current];
    let key = posKey(current.row, current.col);

    while (cameFrom.has(key)) {
        current = cameFrom.get(key);
        path.unshift(current);
        key = posKey(current.row, current.col);
    }

    return path;
}

// BFS (Breadth-First Search)
// Uses a queue - explores all neighbors before going deeper
// Guarantees shortest path in unweighted graphs
function* bfs(maze) {
    const start = { ...maze.start };
    const queue = [start];
    const visited = new Set();
    const cameFrom = new Map();

    visited.add(posKey(start.row, start.col));

    while (queue.length > 0) {
        const current = queue.shift();

        // Mark current cell as visiting
        yield { type: 'visiting', pos: current };

        // Check if goal reached
        if (maze.isGoal(current.row, current.col)) {
            const path = reconstructPath(cameFrom, current);
            yield { type: 'found', path };
            return;
        }

        // Mark as visited
        yield { type: 'visited', pos: current };

        // Explore neighbors
        const neighbors = maze.getNeighbors(current.row, current.col);
        for (const neighbor of neighbors) {
            const key = posKey(neighbor.row, neighbor.col);

            if (!visited.has(key)) {
                visited.add(key);
                cameFrom.set(key, current);
                queue.push(neighbor);
            }
        }
    }

    // No path found
    yield { type: 'not_found' };
}

// DFS (Depth-First Search)
// Uses a stack - goes as deep as possible before backtracking
// Does NOT guarantee shortest path
function* dfs(maze) {
    const start = { ...maze.start };
    const stack = [start];
    const visited = new Set();
    const cameFrom = new Map();

    while (stack.length > 0) {
        const current = stack.pop();
        const key = posKey(current.row, current.col);

        if (visited.has(key)) continue;
        visited.add(key);

        // Mark current cell as visiting
        yield { type: 'visiting', pos: current };

        // Check if goal reached
        if (maze.isGoal(current.row, current.col)) {
            const path = reconstructPath(cameFrom, current);
            yield { type: 'found', path };
            return;
        }

        // Mark as visited
        yield { type: 'visited', pos: current };

        // Explore neighbors (reverse order for consistent behavior)
        const neighbors = maze.getNeighbors(current.row, current.col).reverse();
        for (const neighbor of neighbors) {
            const nkey = posKey(neighbor.row, neighbor.col);

            if (!visited.has(nkey)) {
                cameFrom.set(nkey, current);
                stack.push(neighbor);
            }
        }
    }

    // No path found
    yield { type: 'not_found' };
}

// A* (A-Star) Search
// Uses priority queue with f(n) = g(n) + h(n)
// g(n): actual cost from start
// h(n): heuristic estimate to goal (Manhattan distance)
// Guarantees shortest path when heuristic is admissible
function* astar(maze) {
    const start = { ...maze.start };
    const goal = maze.goal;

    // Heuristic: Manhattan distance
    const heuristic = (row, col) => {
        return Math.abs(row - goal.row) + Math.abs(col - goal.col);
    };

    // Priority queue (simple implementation with sorted array)
    const openSet = [{
        pos: start,
        g: 0,
        f: heuristic(start.row, start.col)
    }];

    const visited = new Set();
    const gScore = new Map();
    const cameFrom = new Map();

    gScore.set(posKey(start.row, start.col), 0);

    while (openSet.length > 0) {
        // Get node with lowest f score
        openSet.sort((a, b) => a.f - b.f);
        const current = openSet.shift();
        const currentKey = posKey(current.pos.row, current.pos.col);

        if (visited.has(currentKey)) continue;
        visited.add(currentKey);

        // Mark current cell as visiting
        yield { type: 'visiting', pos: current.pos };

        // Check if goal reached
        if (maze.isGoal(current.pos.row, current.pos.col)) {
            const path = reconstructPath(cameFrom, current.pos);
            yield { type: 'found', path };
            return;
        }

        // Mark as visited
        yield { type: 'visited', pos: current.pos };

        // Explore neighbors
        const neighbors = maze.getNeighbors(current.pos.row, current.pos.col);
        for (const neighbor of neighbors) {
            const nkey = posKey(neighbor.row, neighbor.col);

            if (visited.has(nkey)) continue;

            const tentativeG = current.g + 1;
            const existingG = gScore.get(nkey);

            if (existingG === undefined || tentativeG < existingG) {
                cameFrom.set(nkey, current.pos);
                gScore.set(nkey, tentativeG);

                const f = tentativeG + heuristic(neighbor.row, neighbor.col);
                openSet.push({ pos: neighbor, g: tentativeG, f });
            }
        }
    }

    // No path found
    yield { type: 'not_found' };
}

// Algorithm registry
const Algorithms = {
    bfs: {
        name: 'BFS（幅優先探索）',
        fn: bfs,
        description: '最短経路を保証、同心円状に探索'
    },
    dfs: {
        name: 'DFS（深さ優先探索）',
        fn: dfs,
        description: '行けるところまで進む、最短とは限らない'
    },
    astar: {
        name: 'A*（エースター）',
        fn: astar,
        description: 'ヒューリスティックで効率的に探索'
    }
};
