export class Grid {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.cells = new Uint8Array(width * height);
        this.nextCells = new Uint8Array(width * height);
    }

    resize(width, height) {
        const newCells = new Uint8Array(width * height);
        // Preserve existing cells where possible
        for (let y = 0; y < Math.min(this.height, height); y++) {
            for (let x = 0; x < Math.min(this.width, width); x++) {
                newCells[y * width + x] = this.cells[y * this.width + x];
            }
        }
        this.width = width;
        this.height = height;
        this.cells = newCells;
        this.nextCells = new Uint8Array(width * height);
    }

    clear() {
        this.cells.fill(0);
    }

    randomize(density = 0.2) {
        for (let i = 0; i < this.cells.length; i++) {
            this.cells[i] = Math.random() < density ? 1 : 0;
        }
    }

    getCell(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return 0;
        return this.cells[y * this.width + x];
    }

    setCell(x, y, value) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.cells[y * this.width + x] = value ? 1 : 0;
        }
    }

    toggleCell(x, y) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            const index = y * this.width + x;
            this.cells[index] = this.cells[index] ? 0 : 1;
        }
    }

    step() {
        // Swap buffers logic is handled by just writing to nextCells and then swapping references? 
        // Or just copy back. Swapping references is faster but we need to be careful not to lose the buffer.
        // Let's just write to nextCells and swap.
        
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                const idx = y * this.width + x;
                const state = this.cells[idx];
                let neighbors = 0;

                // Count neighbors
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        if (dx === 0 && dy === 0) continue;
                        
                        const nx = x + dx;
                        const ny = y + dy;

                        // Wrap-around logic (optional, but requested "infinite scroll like" or "no wrap")
                        // User asked for "infinite scroll like wrap-less canvas" in option 5.
                        // For now, let's do hard edges (dead outside).
                        if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
                            if (this.cells[ny * this.width + nx]) {
                                neighbors++;
                            }
                        }
                    }
                }

                // Apply rules
                if (state === 1 && (neighbors < 2 || neighbors > 3)) {
                    this.nextCells[idx] = 0; // Die
                } else if (state === 0 && neighbors === 3) {
                    this.nextCells[idx] = 1; // Born
                } else {
                    this.nextCells[idx] = state; // Survive
                }
            }
        }

        // Swap buffers
        [this.cells, this.nextCells] = [this.nextCells, this.cells];
    }
    
    // Helper to place a pattern
    placePattern(startX, startY, patternMatrix) {
        const pHeight = patternMatrix.length;
        const pWidth = patternMatrix[0].length;

        for (let y = 0; y < pHeight; y++) {
            for (let x = 0; x < pWidth; x++) {
                if (patternMatrix[y][x]) {
                    this.setCell(startX + x, startY + y, 1);
                }
            }
        }
    }
}
