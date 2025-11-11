const CELL_SIZE = 40;

class Level {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.grid = this.createGrid();
    }

    createGrid() {
        let grid = new Array(this.height);
        for (let y = 0; y < this.height; y++) {
            grid[y] = new Array(this.width).fill(0);
            for (let x = 0; x < this.width; x++) {
                if (x === 0 || x === this.width - 1 || y === 0 || y === this.height - 1) {
                    grid[y][x] = "W";
                }
                else if (x % 2 === 0 && y % 2 === 0) {
                    grid[y][x] = "W";
                }
                else if ((x < 3 && y < 3) || (x >= this.width - 3 && y < 3) || (x < 3 && y >= this.height - 3) || (x >= this.width - 3 && y >= this.height - 3)) {
                    grid[y][x] = 0;
                }
                else if (Math.random() * 100 > 80) { 
                    grid[y][x] = "B"; 
                }
            }
        }
        return grid;
    }

    getCell(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return "W";
        return this.grid[y][x];
    }

    setCell(x, y, value) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.grid[y][x] = value;
        }
    }

    render(ctx) {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                const px = x * CELL_SIZE;
                const py = y * CELL_SIZE;
                ctx.fillStyle = '#00AA00';
                ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
                switch(this.grid[y][x]) {
                    case "W":
                        ctx.fillStyle = '#666666';
                        ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
                        ctx.strokeStyle = '#999999';
                        ctx.lineWidth = 2;
                        ctx.strokeRect(px, py, CELL_SIZE, CELL_SIZE);
                        break;
                    case "B":
                        ctx.fillStyle = '#8B4513';
                        ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
                        ctx.strokeStyle = '#654321';
                        ctx.lineWidth = 2;
                        ctx.strokeRect(px, py, CELL_SIZE, CELL_SIZE);
                        break;
                }
            }
        }
    }
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    move(dx, dy, level) {
        const newX = this.x + dx;
        const newY = this.y + dy;
        const cell = level.getCell(newX, newY);
        if (cell === 0) {
            this.x = newX;
            this.y = newY;
        }
    }

    render(ctx) {
        const px = this.x * CELL_SIZE;
        const py = this.y * CELL_SIZE;
        ctx.fillStyle = '#0000FF';
        ctx.fillRect(px + 5, py + 5, CELL_SIZE - 10, CELL_SIZE - 10);
        ctx.strokeStyle = '#000080';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 5, py + 5, CELL_SIZE - 10, CELL_SIZE - 10);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P', px + CELL_SIZE / 2, py + CELL_SIZE / 2);
    }
}

class Bomb {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.timer = 90;
        this.exploded = false;
    }

    update(level, game) {
        this.timer--;
        if (this.timer <= 0 && !this.exploded) {
            this.exploded = true;
            this.explode(level, game);
        }
    }

    explode(level, game) {
        const explosionCells = [[this.x, this.y]];
        const directions = [[0, -1], [0, 1], [-1, 0], [1, 0]];
        for (const [dx, dy] of directions) {
            for (let i = 1; i < 3; i++) {
                const newX = this.x + dx * i;
                const newY = this.y + dy * i;
                const cell = level.getCell(newX, newY);
                if (cell === "W") break;
                if (cell === "B") {
                    explosionCells.push([newX, newY]);
                    level.setCell(newX, newY, 0);
                    break;
                }
                if (cell === 0) {
                    explosionCells.push([newX, newY]);
                }
            }
        }
        game.explosions = explosionCells;
        for (const [x, y] of explosionCells) {
            if (x === game.player.x && y === game.player.y) {
                if (!(x === this.x && y === this.y)) {
                    game.gameOver = true;
                    alert('Game Over! Une explosion vous a touch�!');
                }
            }
        }
        setTimeout(() => {
            game.explosions = [];
        }, 500);
    }

    render(ctx) {
        const px = this.x * CELL_SIZE;
        const py = this.y * CELL_SIZE;
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, CELL_SIZE / 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFF00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, CELL_SIZE / 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#FF0000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + CELL_SIZE / 2, py + CELL_SIZE / 3);
        ctx.lineTo(px + CELL_SIZE / 2, py + CELL_SIZE / 5);
        ctx.stroke();
    }
}

class Game {
    constructor(width = 15, height = 13) {
        this.level = new Level(width, height);
        this.player = new Player(1, 1);
        this.bombs = [];
        this.explosions = [];
        this.gameOver = false;
    }

    placeBomb() {
        if (!this.bombs.some(bomb => bomb.x === this.player.x && bomb.y === this.player.y)) {
            this.bombs.push(new Bomb(this.player.x, this.player.y));
        }
    }

    update() {
        if (this.gameOver) return;
        this.bombs = this.bombs.filter(bomb => {
            bomb.update(this.level, this);
            return !bomb.exploded;
        });
    }

    render(ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        this.level.render(ctx);
        for (const [x, y] of this.explosions) {
            const px = x * CELL_SIZE;
            const py = y * CELL_SIZE;
            ctx.fillStyle = 'rgba(255, 165, 0, 0.7)';
            ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
        }
        for (let bomb of this.bombs) {
            bomb.render(ctx);
        }
        this.player.render(ctx);
    }
}

let game, canvas, ctx;

document.addEventListener("DOMContentLoaded", () => {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    game = new Game(15, 13);

    document.addEventListener("keydown", (event) => {
        if (game.gameOver) return;
        switch(event.key) {
            case "ArrowUp":
                game.player.move(0, -1, game.level);
                event.preventDefault();
                break;
            case "ArrowDown":
                game.player.move(0, 1, game.level);
                event.preventDefault();
                break;
            case "ArrowLeft":
                game.player.move(-1, 0, game.level);
                event.preventDefault();
                break;
            case "ArrowRight":
                game.player.move(1, 0, game.level);
                event.preventDefault();
                break;
            case " ":
                game.placeBomb();
                event.preventDefault();
                break;
        }
    });

    setInterval(() => {
        game.update();
        game.render(ctx);
    }, 1000 / 30);
});
