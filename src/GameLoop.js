export class GameLoop {
    constructor(grid, renderer, onStep) {
        this.grid = grid;
        this.renderer = renderer;
        this.onStep = onStep; // Callback for UI updates (generation counter)

        this.isRunning = false;
        this.lastFrameTime = 0;
        this.fps = 30;
        this.stepsPerFrame = 1;
        this.interval = 1000 / this.fps;
        this.animationId = null;
        this.generation = 0;
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.lastFrameTime = performance.now();
        this.loop();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    toggle() {
        if (this.isRunning) {
            this.stop();
        } else {
            this.start();
        }
    }

    setSpeed(value) {
        // Value 1-60: Normal FPS
        // Value 61-100: Turbo mode (multiple steps per frame)

        if (value <= 60) {
            this.fps = value;
            this.stepsPerFrame = 1;
            this.interval = 1000 / this.fps;
        } else {
            this.fps = 60; // Max render FPS
            this.interval = 1000 / this.fps;
            // Map 61-100 to 2-41 steps per frame? Or exponential?
            // Let's make it linear for now: 61->2, 100->41
            this.stepsPerFrame = value - 59;
        }
    }

    reset() {
        this.stop();
        this.generation = 0;
        this.onStep(this.generation);
    }

    step() {
        for (let i = 0; i < this.stepsPerFrame; i++) {
            this.grid.step();
            this.generation++;
        }
        this.renderer.draw();
        this.onStep(this.generation);
    }

    loop(timestamp) {
        if (!this.isRunning) return;

        this.animationId = requestAnimationFrame((ts) => this.loop(ts));

        const elapsed = timestamp - this.lastFrameTime;

        if (elapsed > this.interval) {
            this.lastFrameTime = timestamp - (elapsed % this.interval);
            this.step();
        }
    }
}
