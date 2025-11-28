export class Renderer {
    constructor(canvas, grid) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { alpha: false }); // Optimize for no transparency
        this.grid = grid;

        // Viewport state
        this.cellSize = 20;
        this.offsetX = 0;
        this.offsetY = 0;
        this.scale = 1;

        // Colors
        this.colors = {
            background: '#000000',
            grid: '#1a1a1a',
            cell: '#4a90e2',
            ghost: 'rgba(74, 144, 226, 0.4)'
        };

        this.resize();
    }

    resize() {
        this.canvas.width = this.canvas.parentElement.clientWidth;
        this.canvas.height = this.canvas.parentElement.clientHeight;
        this.draw();
    }

    setOffset(x, y) {
        this.offsetX = x;
        this.offsetY = y;
        this.draw();
    }

    zoom(delta, mouseX, mouseY) {
        const zoomFactor = 0.1;
        const newScale = delta > 0 ? this.scale * (1 - zoomFactor) : this.scale * (1 + zoomFactor);

        // Clamp scale
        if (newScale < 0.1 || newScale > 5) return;

        // Zoom towards mouse pointer
        const worldX = (mouseX - this.offsetX) / this.scale;
        const worldY = (mouseY - this.offsetY) / this.scale;

        this.scale = newScale;

        this.offsetX = mouseX - worldX * this.scale;
        this.offsetY = mouseY - worldY * this.scale;

        this.draw();
    }

    pan(dx, dy) {
        this.offsetX += dx;
        this.offsetY += dy;
        this.draw();
    }

    screenToGrid(screenX, screenY) {
        const worldX = (screenX - this.offsetX) / this.scale;
        const worldY = (screenY - this.offsetY) / this.scale;

        const gridX = Math.floor(worldX / this.cellSize);
        const gridY = Math.floor(worldY / this.cellSize);

        return { x: gridX, y: gridY };
    }

    draw(ghostPattern = null, ghostX = 0, ghostY = 0) {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;

        // Clear screen
        ctx.fillStyle = this.colors.background;
        ctx.fillRect(0, 0, width, height);

        ctx.save();
        ctx.translate(this.offsetX, this.offsetY);
        ctx.scale(this.scale, this.scale);

        // Calculate visible range to optimize drawing
        const startCol = Math.floor(-this.offsetX / this.scale / this.cellSize);
        const endCol = Math.floor((width - this.offsetX) / this.scale / this.cellSize) + 1;
        const startRow = Math.floor(-this.offsetY / this.scale / this.cellSize);
        const endRow = Math.floor((height - this.offsetY) / this.scale / this.cellSize) + 1;

        // Draw Grid Lines (only if zoomed in enough)
        if (this.scale * this.cellSize > 5) {
            ctx.strokeStyle = this.colors.grid;
            ctx.lineWidth = 1 / this.scale; // Keep line width constant on screen

            ctx.beginPath();
            // Vertical lines
            for (let x = startCol; x <= endCol; x++) {
                ctx.moveTo(x * this.cellSize, startRow * this.cellSize);
                ctx.lineTo(x * this.cellSize, endRow * this.cellSize);
            }
            // Horizontal lines
            for (let y = startRow; y <= endRow; y++) {
                ctx.moveTo(startCol * this.cellSize, y * this.cellSize);
                ctx.lineTo(endCol * this.cellSize, y * this.cellSize);
            }
            ctx.stroke();
        }

        // Draw Live Cells
        ctx.fillStyle = this.colors.cell;
        // Iterate only over visible area and grid bounds
        const minX = Math.max(0, startCol);
        const maxX = Math.min(this.grid.width, endCol);
        const minY = Math.max(0, startRow);
        const maxY = Math.min(this.grid.height, endRow);

        for (let y = minY; y < maxY; y++) {
            for (let x = minX; x < maxX; x++) {
                if (this.grid.getCell(x, y)) {
                    // Draw cell slightly smaller than grid for visual separation
                    ctx.fillRect(
                        x * this.cellSize + 0.5,
                        y * this.cellSize + 0.5,
                        this.cellSize - 1,
                        this.cellSize - 1
                    );
                }
            }
        }

        // Draw Ghost Pattern
        if (ghostPattern) {
            ctx.fillStyle = this.colors.ghost;
            const pHeight = ghostPattern.length;
            const pWidth = ghostPattern[0].length;

            for (let y = 0; y < pHeight; y++) {
                for (let x = 0; x < pWidth; x++) {
                    if (ghostPattern[y][x]) {
                        ctx.fillRect(
                            (ghostX + x) * this.cellSize + 0.5,
                            (ghostY + y) * this.cellSize + 0.5,
                            this.cellSize - 1,
                            this.cellSize - 1
                        );
                    }
                }
            }
        }

        ctx.restore();
    }
}
