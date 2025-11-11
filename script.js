// Taille d'une cellule en pixels
const CELL_SIZE = 40;

// Classe qui gère le niveau (la grille du jeu)
class Level {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.grid = this.createGrid();
    }

    // Crée la grille 2D avec les murs et briques
    createGrid() {
        let grid = new Array(this.height);
        for (let y = 0; y < this.height; y++) {
            grid[y] = new Array(this.width).fill(0);
            for (let x = 0; x < this.width; x++) {
                // Les murs sur les bords et au centre (pattern)
                if (x === 0 || x === this.width - 1 || y === 0 || y === this.height - 1) {
                    grid[y][x] = "W"; // W = mur indestructible
                }
                else if (x % 2 === 0 && y % 2 === 0) {
                    grid[y][x] = "W"; // Crée un pattern de murs
                }
                // Les zones de départ sans obstacles
                else if ((x < 3 && y < 3) || (x >= this.width - 3 && y < 3) || (x < 3 && y >= this.height - 3) || (x >= this.width - 3 && y >= this.height - 3)) {
                    grid[y][x] = 0; // 0 = case vide
                }
                // Ajoute des briques aléatoirement (80% de chance)
                else if (Math.random() * 100 > 80) { 
                    grid[y][x] = "B"; // B = brique destructible
                }
            }
        }
        return grid;
    }

    // Récupère le contenu d'une cellule de la grille
    getCell(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return "W"; // Hors limites = mur
        return this.grid[y][x];
    }

    // Modifie le contenu d'une cellule de la grille
    setCell(x, y, value) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.grid[y][x] = value;
        }
    }

    // Affiche la grille sur le canvas
    render(ctx) {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                // Convertit les coordonnées de grille en pixels
                const px = x * CELL_SIZE;
                const py = y * CELL_SIZE;
                
                // Fond vert pour toutes les cases
                ctx.fillStyle = '#00AA00';
                ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
                
                // Dessine selon le type de cellule
                switch(this.grid[y][x]) {
                    case "W": // Mur indestructible en gris
                        ctx.fillStyle = '#666666';
                        ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
                        ctx.strokeStyle = '#999999';
                        ctx.lineWidth = 2;
                        ctx.strokeRect(px, py, CELL_SIZE, CELL_SIZE);
                        break;
                    case "B": // Brique en marron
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

// Classe qui gère le joueur Bomberman
class Player {
    constructor(x, y) {
        this.x = x; // Position en grille
        this.y = y;
    }

    // Déplace le joueur si possible
    move(dx, dy, level) {
        const newX = this.x + dx;
        const newY = this.y + dy;
        const cell = level.getCell(newX, newY);
        // On peut se déplacer uniquement sur les cases vides
        if (cell === 0) {
            this.x = newX;
            this.y = newY;
        }
    }

    // Dessine le joueur sur le canvas
    render(ctx) {
        // Convertit les coordonnées de grille en pixels
        const px = this.x * CELL_SIZE;
        const py = this.y * CELL_SIZE;
        
        // Dessine un carré bleu
        ctx.fillStyle = '#0000FF';
        ctx.fillRect(px + 5, py + 5, CELL_SIZE - 10, CELL_SIZE - 10);
        ctx.strokeStyle = '#000080';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 5, py + 5, CELL_SIZE - 10, CELL_SIZE - 10);
        
        // Dessine un "P" pour identifier le joueur
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P', px + CELL_SIZE / 2, py + CELL_SIZE / 2);
    }
}

// Classe qui gère les bombes
class Bomb {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.timer = 90; // La bombe explose après 3 secondes (30 FPS * 3)
        this.exploded = false;
    }

    // Met à jour la bombe (compte le temps avant explosion)
    update(level, game) {
        this.timer--;
        if (this.timer <= 0 && !this.exploded) {
            this.exploded = true;
            this.explode(level, game);
        }
    }

    // Gère l'explosion de la bombe
    explode(level, game) {
        // Crée une liste des cellules qui vont exploser (centre + 4 directions)
        const explosionCells = [[this.x, this.y]];
        const directions = [[0, -1], [0, 1], [-1, 0], [1, 0]]; // Haut, bas, gauche, droite
        
        // Pour chaque direction, étend l'explosion jusqu'à un mur
        for (const [dx, dy] of directions) {
            for (let i = 1; i < 3; i++) { // Rayon de 2 cases
                const newX = this.x + dx * i;
                const newY = this.y + dy * i;
                const cell = level.getCell(newX, newY);
                
                // Les murs indestructibles arrêtent l'explosion
                if (cell === "W") break;
                
                // Les briques sont détruites et arrêtent aussi l'explosion
                if (cell === "B") {
                    explosionCells.push([newX, newY]);
                    level.setCell(newX, newY, 0); // Remplace la brique par du vide
                    break;
                }
                
                // Les cases vides sont ajoutées à l'explosion
                if (cell === 0) {
                    explosionCells.push([newX, newY]);
                }
            }
        }
        
        // Stocke les cellules qui explosent pour l'affichage
        game.explosions = explosionCells;
        
        // Vérifie si le joueur est touché par l'explosion
        for (const [x, y] of explosionCells) {
            if (x === game.player.x && y === game.player.y) {
                // Le joueur peut survivre s'il est au centre de la bombe
                if (!(x === this.x && y === this.y)) {
                    game.gameOver = true;
                    alert('Game Over! Une explosion vous a touché!');
                }
            }
        }
        
        // Enlève les explosions après 0.5 secondes
        setTimeout(() => {
            game.explosions = [];
        }, 500);
    }

    // Dessine la bombe sur le canvas
    render(ctx) {
        const px = this.x * CELL_SIZE;
        const py = this.y * CELL_SIZE;
        
        // Dessine un cercle noir (la bombe)
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, CELL_SIZE / 3, 0, Math.PI * 2);
        ctx.fill();
        
        // Bordure jaune autour de la bombe
        ctx.strokeStyle = '#FFFF00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, CELL_SIZE / 3, 0, Math.PI * 2);
        ctx.stroke();
        
        // Mèche rouge sur la bombe
        ctx.strokeStyle = '#FF0000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + CELL_SIZE / 2, py + CELL_SIZE / 3);
        ctx.lineTo(px + CELL_SIZE / 2, py + CELL_SIZE / 5);
        ctx.stroke();
    }
}

// Classe principale qui gère le jeu entier
class Game {
    constructor(width = 15, height = 13) {
        this.level = new Level(width, height); // Crée le niveau
        this.player = new Player(1, 1); // Crée le joueur au coin haut-gauche
        this.bombs = []; // Liste des bombes en cours
        this.explosions = []; // Liste des cellules en explosion
        this.gameOver = false; // État du jeu
    }

    // Place une bombe à la position du joueur
    placeBomb() {
        // Vérifie qu'il n'y a pas déjà une bombe à cette position
        if (!this.bombs.some(bomb => bomb.x === this.player.x && bomb.y === this.player.y)) {
            this.bombs.push(new Bomb(this.player.x, this.player.y));
        }
    }

    // Met à jour l'état du jeu chaque frame
    update() {
        if (this.gameOver) return; // Arrête les mises à jour si le jeu est terminé

        // Met à jour chaque bombe
        this.bombs = this.bombs.filter(bomb => {
            bomb.update(this.level, this);
            return !bomb.exploded; // Enlève les bombes qui ont explosé
        });
    }

    // Affiche le jeu entier sur le canvas
    render(ctx) {
        // Efface le canvas en noir
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        
        // Affiche le niveau (grille)
        this.level.render(ctx);
        
        // Affiche les explosions en orange semi-transparent
        for (const [x, y] of this.explosions) {
            const px = x * CELL_SIZE;
            const py = y * CELL_SIZE;
            ctx.fillStyle = 'rgba(255, 165, 0, 0.7)'; // Orange 70% opaque
            ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
        }
        
        // Affiche toutes les bombes
        for (let bomb of this.bombs) {
            bomb.render(ctx);
        }
        
        // Affiche le joueur (en dernier pour qu'il soit devant)
        this.player.render(ctx);
    }
}

// Variables globales pour le jeu et le canvas
let game, canvas, ctx;

// Initialise le jeu au chargement de la page
document.addEventListener("DOMContentLoaded", () => {
    // Récupère l'élément canvas et son contexte de dessin
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    // Crée une instance du jeu
    game = new Game(15, 13);

    // Gère les touches du clavier
    document.addEventListener("keydown", (event) => {
        if (game.gameOver) return; // Ignore les entrées si le jeu est terminé

        switch(event.key) {
            case "ArrowUp":
                game.player.move(0, -1, game.level); // Déplace vers le haut
                event.preventDefault();
                break;
            case "ArrowDown":
                game.player.move(0, 1, game.level); // Déplace vers le bas
                event.preventDefault();
                break;
            case "ArrowLeft":
                game.player.move(-1, 0, game.level); // Déplace vers la gauche
                event.preventDefault();
                break;
            case "ArrowRight":
                game.player.move(1, 0, game.level); // Déplace vers la droite
                event.preventDefault();
                break;
            case " ": // Espace pour placer une bombe
                game.placeBomb();
                event.preventDefault();
                break;
        }
    });

    // Boucle de jeu principale qui tourne à 30 FPS
    setInterval(() => {
        game.update(); // Met à jour l'état du jeu
        game.render(ctx); // Affiche le jeu
    }, 1000 / 30);
});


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

// Variables globales pour le jeu et le canvas
let game, canvas, ctx;

// Initialise le jeu au chargement de la page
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
