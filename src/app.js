// Main application

class MazeApp {
    constructor() {
        // Canvas and maze instances
        this.canvasLeft = document.getElementById('canvas-left');
        this.canvasRight = document.getElementById('canvas-right');

        this.mazeLeft = new Maze(this.canvasLeft, 20, 20);
        this.mazeRight = new Maze(this.canvasRight, 20, 20);

        // Algorithm generators
        this.generatorLeft = null;
        this.generatorRight = null;

        // Animation state
        this.isRunning = false;
        this.animationId = null;
        this.speed = 50;
        this.startTime = 0;

        // Drawing state for wall placement
        this.isDrawing = false;
        this.drawMode = null; // 'wall' or 'empty'

        // UI elements
        this.elements = {
            algoLeft: document.getElementById('algo-left'),
            algoRight: document.getElementById('algo-right'),
            visitedLeft: document.getElementById('visited-left'),
            visitedRight: document.getElementById('visited-right'),
            pathLeft: document.getElementById('path-left'),
            pathRight: document.getElementById('path-right'),
            timeLeft: document.getElementById('time-left'),
            timeRight: document.getElementById('time-right'),
            statusLeft: document.getElementById('status-left'),
            statusRight: document.getElementById('status-right'),
            btnStart: document.getElementById('btn-start'),
            btnReset: document.getElementById('btn-reset'),
            btnGenerate: document.getElementById('btn-generate'),
            btnClear: document.getElementById('btn-clear'),
            speedSlider: document.getElementById('speed')
        };

        this.init();
    }

    init() {
        // Generate initial maze
        this.generateMaze();

        // Setup resize handler
        this.resizeCanvases();
        window.addEventListener('resize', () => this.resizeCanvases());

        // Setup button handlers
        this.elements.btnStart.addEventListener('click', () => this.start());
        this.elements.btnReset.addEventListener('click', () => this.reset());
        this.elements.btnGenerate.addEventListener('click', () => this.generateMaze());
        this.elements.btnClear.addEventListener('click', () => this.clearWalls());

        // Speed slider
        this.elements.speedSlider.addEventListener('input', (e) => {
            this.speed = parseInt(e.target.value);
        });

        // Mouse/touch handlers for wall placement on left canvas
        this.setupDrawingHandlers(this.canvasLeft, this.mazeLeft);
    }

    setupDrawingHandlers(canvas, maze) {
        const getPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            let x, y;

            if (e.touches) {
                x = e.touches[0].clientX - rect.left;
                y = e.touches[0].clientY - rect.top;
            } else {
                x = e.clientX - rect.left;
                y = e.clientY - rect.top;
            }

            return maze.pixelToGrid(x, y);
        };

        const handleStart = (e) => {
            if (this.isRunning) return;

            const pos = getPos(e);
            if (!pos) return;

            const cell = maze.grid[pos.row][pos.col];
            if (cell === CellType.START || cell === CellType.GOAL) return;

            this.isDrawing = true;
            this.drawMode = cell === CellType.WALL ? 'empty' : 'wall';

            maze.setWall(pos.row, pos.col, this.drawMode === 'wall');
            this.syncMazes();
            this.drawAll();

            e.preventDefault();
        };

        const handleMove = (e) => {
            if (!this.isDrawing || this.isRunning) return;

            const pos = getPos(e);
            if (!pos) return;

            maze.setWall(pos.row, pos.col, this.drawMode === 'wall');
            this.syncMazes();
            this.drawAll();

            e.preventDefault();
        };

        const handleEnd = () => {
            this.isDrawing = false;
            this.drawMode = null;
        };

        canvas.addEventListener('mousedown', handleStart);
        canvas.addEventListener('mousemove', handleMove);
        canvas.addEventListener('mouseup', handleEnd);
        canvas.addEventListener('mouseleave', handleEnd);

        canvas.addEventListener('touchstart', handleStart, { passive: false });
        canvas.addEventListener('touchmove', handleMove, { passive: false });
        canvas.addEventListener('touchend', handleEnd);
    }

    resizeCanvases() {
        const panels = document.querySelectorAll('.maze-wrapper');

        panels.forEach((panel, index) => {
            const width = panel.clientWidth;
            const height = panel.clientHeight;
            const maze = index === 0 ? this.mazeLeft : this.mazeRight;
            maze.resize(width, height);
        });
    }

    syncMazes() {
        // Copy grid from left to right
        this.mazeRight.copyGrid(this.mazeLeft);
    }

    generateMaze() {
        if (this.isRunning) return;

        this.mazeLeft.generateMaze();
        this.syncMazes();
        this.resetStats();
        this.drawAll();
    }

    clearWalls() {
        if (this.isRunning) return;

        this.mazeLeft.clearWalls();
        this.syncMazes();
        this.resetStats();
        this.drawAll();
    }

    reset() {
        this.stop();
        this.mazeLeft.resetState();
        this.mazeRight.resetState();
        this.resetStats();
        this.drawAll();
        this.updateUI(false);
    }

    resetStats() {
        this.elements.visitedLeft.textContent = '0';
        this.elements.visitedRight.textContent = '0';
        this.elements.pathLeft.textContent = '-';
        this.elements.pathRight.textContent = '-';
        this.elements.timeLeft.textContent = '-';
        this.elements.timeRight.textContent = '-';
        this.elements.statusLeft.textContent = '';
        this.elements.statusLeft.className = 'stat-item status';
        this.elements.statusRight.textContent = '';
        this.elements.statusRight.className = 'stat-item status';
    }

    start() {
        if (this.isRunning) {
            this.stop();
            return;
        }

        // Reset state
        this.mazeLeft.resetState();
        this.mazeRight.resetState();
        this.resetStats();

        // Get selected algorithms
        const algoLeft = this.elements.algoLeft.value;
        const algoRight = this.elements.algoRight.value;

        // Create generators
        this.generatorLeft = Algorithms[algoLeft].fn(this.mazeLeft);
        this.generatorRight = Algorithms[algoRight].fn(this.mazeRight);

        // Start animation
        this.isRunning = true;
        this.startTime = performance.now();
        this.updateUI(true);
        this.animate();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        this.updateUI(false);
    }

    animate() {
        if (!this.isRunning) return;

        // Calculate delay based on speed
        const delay = Math.max(1, 101 - this.speed);

        const step = () => {
            if (!this.isRunning) return;

            let leftDone = !this.generatorLeft;
            let rightDone = !this.generatorRight;

            // Step left algorithm
            if (this.generatorLeft) {
                const result = this.generatorLeft.next();

                if (result.done) {
                    leftDone = true;
                    this.generatorLeft = null;
                } else {
                    this.processStep(result.value, this.mazeLeft, 'left');
                }
            }

            // Step right algorithm
            if (this.generatorRight) {
                const result = this.generatorRight.next();

                if (result.done) {
                    rightDone = true;
                    this.generatorRight = null;
                } else {
                    this.processStep(result.value, this.mazeRight, 'right');
                }
            }

            // Update stats
            this.updateStats();

            // Draw
            this.drawAll();

            // Check if both done
            if (leftDone && rightDone) {
                this.stop();
                return;
            }

            // Schedule next step
            setTimeout(() => {
                this.animationId = requestAnimationFrame(step);
            }, delay);
        };

        this.animationId = requestAnimationFrame(step);
    }

    processStep(stepData, maze, side) {
        const elements = {
            status: side === 'left' ? this.elements.statusLeft : this.elements.statusRight,
            path: side === 'left' ? this.elements.pathLeft : this.elements.pathRight,
            time: side === 'left' ? this.elements.timeLeft : this.elements.timeRight
        };

        switch (stepData.type) {
            case 'visiting':
                maze.setVisiting(stepData.pos.row, stepData.pos.col);
                break;

            case 'visited':
                maze.setVisited(stepData.pos.row, stepData.pos.col);
                break;

            case 'found':
                maze.setPath(stepData.path);
                elements.path.textContent = stepData.path.length;
                elements.status.textContent = '✓';
                elements.status.className = 'stat-item status found';
                elements.time.textContent = this.formatTime(performance.now() - this.startTime);
                break;

            case 'not_found':
                elements.status.textContent = '✗';
                elements.status.className = 'stat-item status not-found';
                elements.path.textContent = '-';
                elements.time.textContent = this.formatTime(performance.now() - this.startTime);
                break;
        }
    }

    updateStats() {
        this.elements.visitedLeft.textContent = this.mazeLeft.getVisitedCount();
        this.elements.visitedRight.textContent = this.mazeRight.getVisitedCount();
    }

    formatTime(ms) {
        if (ms < 1000) {
            return Math.round(ms) + 'ms';
        }
        return (ms / 1000).toFixed(2) + 's';
    }

    updateUI(running) {
        this.elements.btnStart.textContent = running ? '⏹ 停止' : '▶ スタート';
        this.elements.btnGenerate.disabled = running;
        this.elements.btnClear.disabled = running;
        this.elements.algoLeft.disabled = running;
        this.elements.algoRight.disabled = running;
    }

    drawAll() {
        this.mazeLeft.draw();
        this.mazeRight.draw();
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new MazeApp();
});
