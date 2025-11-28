import { Grid } from './Grid.js';
import { Renderer } from './Renderer.js';
import { GameLoop } from './GameLoop.js';
import { UI } from './UI.js';

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const generationCounter = document.getElementById('generation-counter');

    // Initialize components
    // Grid size: large enough to feel infinite-ish, but fixed for now.
    // 800x800 is requested (16x area of 200x200).
    const grid = new Grid(800, 800);
    grid.randomize(0.15); // Start with some random noise

    const renderer = new Renderer(canvas, grid);

    // Center the view initially
    // Assuming cell size 20, grid 200x200 = 4000x4000 pixels world
    // Center of world = 2000, 2000
    // Center of screen (approx 800x600) -> offset needs to be calculated
    // Renderer.setOffset will be called by zoom/pan, but let's set initial
    renderer.offsetX = (canvas.width - grid.width * renderer.cellSize) / 2;
    renderer.offsetY = (canvas.height - grid.height * renderer.cellSize) / 2;
    renderer.draw();

    const gameLoop = new GameLoop(grid, renderer, (gen) => {
        generationCounter.textContent = `Gen: ${gen}`;
    });

    const ui = new UI(grid, renderer, gameLoop);

    // Handle Window Resize
    window.addEventListener('resize', () => {
        renderer.resize();
    });
});
