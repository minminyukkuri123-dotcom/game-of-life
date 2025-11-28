import { PATTERNS } from './PatternLibrary.js';

export class UI {
    constructor(grid, renderer, gameLoop) {
        this.grid = grid;
        this.renderer = renderer;
        this.gameLoop = gameLoop;

        this.selectedPattern = null;
        this.isPanMode = false;
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;
        this.ghostX = 0;
        this.ghostY = 0;

        this.initControls();
        this.initCanvasEvents();
        this.initPatternList();
    }

    initControls() {
        // Buttons
        document.getElementById('btn-play').addEventListener('click', () => {
            this.gameLoop.toggle();
            this.updatePlayButton();
        });

        document.getElementById('btn-step').addEventListener('click', () => {
            this.gameLoop.stop();
            this.updatePlayButton();
            this.gameLoop.step();
        });

        document.getElementById('btn-reset').addEventListener('click', () => {
            this.resetGame();
        });

        document.getElementById('btn-clear').addEventListener('click', () => {
            this.clearGame();
        });

        document.getElementById('btn-random').addEventListener('click', () => {
            this.randomizeGame();
        });

        document.getElementById('btn-pan').addEventListener('click', () => {
            this.togglePanMode();
        });

        // Speed Slider
        const speedSlider = document.getElementById('speed-slider');
        speedSlider.addEventListener('input', (e) => {
            this.gameLoop.setSpeed(parseInt(e.target.value));
        });

        // Keyboard Shortcuts
        document.addEventListener('keydown', (e) => {
            // Ignore if focus is on an input (though we don't have many)
            if (e.target.tagName === 'INPUT') return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault(); // Prevent scrolling
                    this.gameLoop.toggle();
                    this.updatePlayButton();
                    break;
                case 'ArrowRight':
                case 'KeyS':
                    this.gameLoop.stop();
                    this.updatePlayButton();
                    this.gameLoop.step();
                    break;
                case 'KeyC':
                case 'Backspace':
                case 'Delete':
                    this.clearGame();
                    break;
                case 'KeyR':
                    this.randomizeGame();
                    break;
                case 'KeyH':
                    this.togglePanMode();
                    break;
                case 'Escape':
                    if (this.selectedPattern) {
                        this.selectedPattern = null;
                        document.querySelectorAll('.pattern-item').forEach(el => el.classList.remove('active'));
                    }
                    if (this.isPanMode) {
                        this.togglePanMode(); // Turn off pan mode on Esc too? Or just keep it separate.
                        // Let's turn it off for consistency with "canceling" a mode.
                    }
                    break;
            }
        });
    }

    togglePanMode() {
        this.isPanMode = !this.isPanMode;
        const btn = document.getElementById('btn-pan');
        if (this.isPanMode) {
            btn.classList.add('active');
            this.renderer.canvas.style.cursor = 'grab';
            // Deselect pattern if any
            if (this.selectedPattern) {
                this.selectedPattern = null;
                document.querySelectorAll('.pattern-item').forEach(el => el.classList.remove('active'));
            }
        } else {
            btn.classList.remove('active');
            this.renderer.canvas.style.cursor = 'crosshair';
        }
    }

    resetGame() {
        this.gameLoop.reset();
        this.grid.clear();
        this.grid.randomize();
        this.renderer.draw();
        this.updatePlayButton();
    }

    clearGame() {
        this.gameLoop.stop();
        this.grid.clear();
        this.gameLoop.generation = 0;
        this.gameLoop.onStep(0);
        this.renderer.draw();
        this.updatePlayButton();
    }

    randomizeGame() {
        this.grid.randomize();
        this.renderer.draw();
    }

    updatePlayButton() {
        const btn = document.getElementById('btn-play');
        const icon = btn.querySelector('.icon');
        if (this.gameLoop.isRunning) {
            icon.textContent = '⏸';
            btn.title = 'Pause (Space)';
        } else {
            icon.textContent = '▶';
            btn.title = 'Play (Space)';
        }
    }

    initCanvasEvents() {
        const canvas = this.renderer.canvas;

        canvas.addEventListener('mousedown', (e) => {
            // Middle click or Space+Click could be pan, but let's stick to:
            // Left click: Toggle cell / Place pattern
            // Right click / Drag: Pan

            if (e.button === 0) { // Left Click
                if (this.isPanMode) {
                    this.isDragging = true;
                    this.lastMouseX = e.clientX;
                    this.lastMouseY = e.clientY;
                    canvas.style.cursor = 'grabbing';
                } else if (this.selectedPattern) {
                    this.placePattern();
                } else {
                    const rect = canvas.getBoundingClientRect();
                    const pos = this.renderer.screenToGrid(e.clientX - rect.left, e.clientY - rect.top);
                    this.grid.toggleCell(pos.x, pos.y);
                    this.renderer.draw();
                }
            } else if (e.button === 1 || e.button === 2) { // Middle or Right Click
                this.isDragging = true;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                canvas.style.cursor = 'grabbing';
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            if (this.isDragging) {
                const dx = e.clientX - this.lastMouseX;
                const dy = e.clientY - this.lastMouseY;
                this.renderer.pan(dx, dy);
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
            } else {
                // Ghost logic only if NOT panning
                if (!this.isPanMode) {
                    const pos = this.renderer.screenToGrid(mouseX, mouseY);
                    this.ghostX = pos.x;
                    this.ghostY = pos.y;

                    if (this.selectedPattern) {
                        this.renderer.draw(this.selectedPattern.matrix, this.ghostX, this.ghostY);
                    } else {
                        if (this.renderer.ghostPattern) {
                            this.renderer.draw();
                        }
                    }
                }
            }
        });

        canvas.addEventListener('mouseup', () => {
            this.isDragging = false;
            if (this.isPanMode) {
                canvas.style.cursor = 'grab';
            } else {
                canvas.style.cursor = 'crosshair';
            }
        });

        canvas.addEventListener('mouseleave', () => {
            this.isDragging = false;
            if (this.isPanMode) {
                canvas.style.cursor = 'grab';
            } else {
                canvas.style.cursor = 'crosshair';
            }
        });

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            this.renderer.zoom(e.deltaY, mouseX, mouseY);
        }, { passive: false });

        // Prevent context menu on right click
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    initPatternList() {
        const listContainer = document.getElementById('pattern-list');

        for (const [category, patterns] of Object.entries(PATTERNS)) {
            const categoryContainer = document.createElement('div');
            categoryContainer.className = 'category-container';

            const categoryHeader = document.createElement('h3');
            categoryHeader.className = 'category-header';
            categoryHeader.innerHTML = `<span class="toggle-icon">▼</span> ${category}`;

            const patternsList = document.createElement('div');
            patternsList.className = 'category-patterns';

            // Toggle logic
            categoryHeader.addEventListener('click', () => {
                categoryContainer.classList.toggle('collapsed');
            });

            patterns.forEach(pattern => {
                const item = document.createElement('div');
                item.className = 'pattern-item';
                item.innerHTML = `
                    <span class="pattern-name">${pattern.name}</span>
                    <span class="pattern-desc">${pattern.description}</span>
                `;

                item.addEventListener('click', () => {
                    // Toggle selection
                    if (this.selectedPattern === pattern) {
                        this.selectedPattern = null;
                        item.classList.remove('active');
                    } else {
                        // Remove active class from all
                        document.querySelectorAll('.pattern-item').forEach(el => el.classList.remove('active'));
                        this.selectedPattern = pattern;
                        item.classList.add('active');
                    }
                });

                patternsList.appendChild(item);
            });

            categoryContainer.appendChild(categoryHeader);
            categoryContainer.appendChild(patternsList);
            listContainer.appendChild(categoryContainer);
        }
    }

    placePattern() {
        if (!this.selectedPattern) return;

        this.grid.placePattern(this.ghostX, this.ghostY, this.selectedPattern.matrix);
        this.renderer.draw();

        // Optional: Deselect after placement? 
        // User requirement: "配置後はすぐ次の配置ができるようにする" (Enable placing next one immediately)
        // So we keep it selected.
    }
}
