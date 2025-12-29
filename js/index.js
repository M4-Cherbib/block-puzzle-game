class GridPuzzleGame {
   constructor(canvas, gridSize = 8) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.gridSize = gridSize;
        this.boxes = [];
        this.goalBoxes = [];
        this.isWon = false;
        this.isAnimating = false;
        this.animationSpeed = 0.2;
        this.backgroundColor = '#f0f0f0';
        this.gridColor = '#d0d0d0';
        this.borderColor = '#808080';
        this.characterColors = {
            'R': '#e74c3c',  // Red
            'G': '#2ecc71',  // Green
            'B': '#3498db',  // Blue
            'Y': '#f39c12'   // Yellow
        };
        this.winOverlayColor = 'rgba(0, 0, 0, 0.7)';
        this.winTextColor = '#000000';
        this.winTextShadowColor = 'rgba(0, 0, 0, 0.5)';
        this.currentLevel = 0;
        this.levels = [];
        this.particles = [];
        this.isShowingWinAnimation = false;

        // Timer properties
        this.timeLimit = 60;
        this.timeRemaining = this.timeLimit;
        this.timerInterval = null;

        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        const containerWidth = this.canvas.parentElement.clientWidth;
        const containerHeight = window.innerHeight;
        const size = Math.min(containerWidth, containerHeight * 0.9);
        
        this.canvas.width = size;
        this.canvas.height = size * 1.2; // Make canvas taller to accommodate timer
        this.cellSize = size / (this.gridSize + 4);
        this.headerHeight = size * 0.2; // Height for timer and goal boxes

        this.draw();
    }

    loadLevels(levels) {
        this.levels = levels;
    }

    loadLevel(levelIndex) {
        if (levelIndex >= this.levels.length) {
            console.log('All levels completed!');
            return;
        }

        const level = this.levels[levelIndex];
        this.boxes = [];
        this.goalBoxes = [];

        // Load character boxes
        level.characterBoxes.forEach(box => {
            this.boxes.push({
                x: box.x,
                y: box.y,
                type: 'character',
                color: this.characterColors[box.color],
                colorCode: box.color,
                animX: box.x,
                animY: box.y
            });
        });

        // Load border boxes
        level.borderBoxes.forEach(box => {
            this.boxes.push({
                x: box.x,
                y: box.y,
                type: 'border',
                color: this.borderColor,
                animX: box.x,
                animY: box.y
            });
        });

        // Load goal shape
        level.goalShape.forEach(box => {
            this.goalBoxes.push({
                x: box.x + this.gridSize + 1,
                y: box.y,
                type: 'goal',
                color: this.characterColors[box.color],
                colorCode: box.color
            });
        });

        this.currentLevel = levelIndex;
        this.isWon = false;
        this.isShowingWinAnimation = false;
        this.particles = [];

        // Reset and start timer
        this.timeLimit = level.timeLimit || 60; // Use level-specific time limit or default to 60 seconds
        this.timeRemaining = this.timeLimit;
        this.startTimer();

        this.draw();
    }

    startTimer() {
        this.stopTimer(); // Clear any existing timer
        this.timerInterval = setInterval(() => {
            this.timeRemaining--;
            if (this.timeRemaining <= 0) {
                this.gameOver(false);
            }
            this.draw(); // Redraw to update timer display
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
    }

    init() {
        this.loadLevel(0);
    }

    draw() {
        this.ctx.fillStyle = this.backgroundColor;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw main grid
        this.ctx.strokeStyle = this.gridColor;
        this.ctx.lineWidth = 1;
        for (let i = 0; i <= this.gridSize; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.cellSize, 0);
            this.ctx.lineTo(i * this.cellSize, this.gridSize * this.cellSize);
            this.ctx.stroke();
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.cellSize);
            this.ctx.lineTo(this.gridSize * this.cellSize, i * this.cellSize);
            this.ctx.stroke();
        }

        // Draw boxes
        this.boxes.forEach(box => {
            this.drawRoundedRect(
                box.animX * this.cellSize + 2,
                box.animY * this.cellSize + 2,
                this.cellSize - 4,
                this.cellSize - 4,
                10,
                box.color
            );
        });

        // Draw goal shape
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.fillRect(this.gridSize * this.cellSize, 0, 4 * this.cellSize, this.canvas.height);
        this.goalBoxes.forEach(box => {
            this.drawRoundedRect(
                box.x * this.cellSize + 2,
                box.y * this.cellSize + 2,
                this.cellSize - 4,
                this.cellSize - 4,
                10,
                box.color
            );
        });

    
        // Draw debris
        if (this.isShowingWinAnimation) {
            this.particles.forEach(particle => {
                this.ctx.beginPath();
                this.ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
                this.ctx.fillStyle = particle.color + Math.floor(particle.opacity * 255).toString(16).padStart(2, '0');
                this.ctx.fill();
            });

            this.updateDebris();
            requestAnimationFrame(() => this.draw());
        }

        // Draw win message
        if (this.isWon) {
            this.ctx.fillStyle = this.winOverlayColor;
           // this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.font = `bold ${this.cellSize}px Arial`;
            this.ctx.fillStyle = this.winTextColor;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.shadowColor = this.winTextShadowColor;
            this.ctx.shadowBlur = 4;
            this.ctx.shadowOffsetX = 5;
            this.ctx.shadowOffsetY = 5;
            //this.ctx.fillText('Level Completed', this.canvas.width / 2, this.canvas.height / 2);
            this.ctx.fillText('Level Completed', this.canvas.width  / 2, this.canvas.height - 280);

            this.ctx.shadowColor = 'transparent';
        }
    }

    drawRoundedRect(x, y, width, height, radius, color) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + radius, y);
        this.ctx.arcTo(x + width, y, x + width, y + height, radius);
        this.ctx.arcTo(x + width, y + height, x, y + height, radius);
        this.ctx.arcTo(x, y + height, x, y, radius);
        this.ctx.arcTo(x, y, x + width, y, radius);
        this.ctx.closePath();
        this.ctx.fillStyle = color;
        this.ctx.fill();
    }

    move(direction) {
        if (this.isWon || this.isAnimating) return;

        const dx = direction === 'right' ? 1 : (direction === 'left' ? -1 : 0);
        const dy = direction === 'down' ? 1 : (direction === 'up' ? -1 : 0);

        this.boxes.sort((a, b) => {
            if (dx > 0) return b.x - a.x;
            if (dx < 0) return a.x - b.x;
            if (dy > 0) return b.y - a.y;
            if (dy < 0) return a.y - b.y;
            return 0;
        });

        let hasMovement = false;
        this.boxes.forEach(box => {
            if (box.type === 'character') {
                let newX = box.x + dx;
                let newY = box.y + dy;

                while (newX >= 0 && newX < this.gridSize && newY >= 0 && newY < this.gridSize &&
                       !this.isCollision(newX, newY, box)) {
                    box.x = newX;
                    box.y = newY;
                    newX += dx;
                    newY += dy;
                    hasMovement = true;
                }
            }
        });

        if (hasMovement) {
            this.isAnimating = true;
            this.animateMovement();
        }
    }

    animateMovement() {
        let allFinished = true;
        this.boxes.forEach(box => {
            const dx = box.x - box.animX;
            const dy = box.y - box.animY;
            if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
                box.animX += dx * this.animationSpeed;
                box.animY += dy * this.animationSpeed;
                allFinished = false;
            } else {
                box.animX = box.x;
                box.animY = box.y;
            }
        });

        this.draw();

        if (!allFinished) {
            requestAnimationFrame(() => this.animateMovement());
        } else {
            this.isAnimating = false;
            this.checkWinCondition();
        }
    }

    isCollision(x, y, currentBox) {
        return this.boxes.some(box => 
            box !== currentBox && 
            box.x === x && 
            box.y === y && 
            (box.type === 'border' || box.type === 'character')
        );
    }
 checkWinCondition() {
        const characterBoxes = this.boxes.filter(box => box.type === 'character');
        const constructedShape = this.getConstructedShape(characterBoxes);
        const goalShape = this.getGoalShape();

        if (this.compareShapes(constructedShape, goalShape)) {
            console.log('Level completed!');
            this.isWon = true;
            this.isShowingWinAnimation = true;
            this.stopTimer();
            this.createDebris();
            this.draw();
            
            // Load next level after a longer delay to show the animation
            setTimeout(() => {
                this.isShowingWinAnimation = false;
                this.particles = [];
                this.loadLevel(this.currentLevel + 1);
            }, 3000);
        }
    }



    getConstructedShape(characterBoxes) {
        const minX = Math.min(...characterBoxes.map(box => box.x));
        const minY = Math.min(...characterBoxes.map(box => box.y));
        return characterBoxes.map(box => ({
            x: box.x - minX,
            y: box.y - minY,
            colorCode: box.colorCode
        }));
    }

    getGoalShape() {
        const minX = Math.min(...this.goalBoxes.map(box => box.x - this.gridSize - 1));
        const minY = Math.min(...this.goalBoxes.map(box => box.y));
        return this.goalBoxes.map(box => ({
            x: box.x - this.gridSize - 1 - minX,
            y: box.y - minY,
            colorCode: box.colorCode
        }));
    }

    compareShapes(shape1, shape2) {
        if (shape1.length !== shape2.length) return false;

        const sortedShape1 = this.sortShape(shape1);
        const sortedShape2 = this.sortShape(shape2);

        for (let i = 0; i < sortedShape1.length; i++) {
            if (sortedShape1[i].x !== sortedShape2[i].x ||
                sortedShape1[i].y !== sortedShape2[i].y ||
                sortedShape1[i].colorCode !== sortedShape2[i].colorCode) {
                return false;
            }
        }

        return true;
    }

    sortShape(shape) {
        return shape.sort((a, b) => {
            if (a.y !== b.y) return a.y - b.y;
            if (a.x !== b.x) return a.x - b.x;
            return a.colorCode.localeCompare(b.colorCode);
        });
    }

    createDebris() {
        const numParticles = 1000;
        for (let i = 0; i < numParticles; i++) {
            this.particles.push({
                x: this.canvas.width / 2,
                y: this.canvas.height / 2,
                radius: Math.random() * 50 + 2,
                color: this.getRandomColor(),
                velocity: {
                    x: (Math.random() - 0.5) * 100,
                    y: (Math.random() - 0.5) * 100
                },
                gravity: 0.5,
                opacity: 1
            });
        }
    }

    getRandomColor() {
        const colors = Object.values(this.characterColors);
        return colors[Math.floor(Math.random() * colors.length)];
    }

    updateDebris() {
        this.particles.forEach(particle => {
            particle.x += particle.velocity.x;
            particle.y += particle.velocity.y;
            particle.velocity.y += particle.gravity;
            particle.opacity -= 0.01;

            if (particle.opacity <= 0) {
                const index = this.particles.indexOf(particle);
                this.particles.splice(index, 1);
            }
        });
    }
}

// Set up the game
const canvas = document.getElementById('gameCanvas');
const game = new GridPuzzleGame(canvas);

// Define custom levels
const levels = [


/////////  ##START##   MY EDIT MOHAMED///////////////////////

{    
    // willi temossonin
   characterBoxes: [
       { x: 1, y: 1, color: 'G' },
       { x: 1, y: 3, color: 'G' },
       { x: 1, y: 5, color: 'G' },
   ],
   // El 7odod
   borderBoxes: [
       { x: 1, y: 2 },
       { x: 2, y: 4 },
       { x: 3, y: 6 },
       { x: 4, y: 1 },
       { x: 5, y: 7 },
       { x: 6, y: 5 },
       { x: 7, y: 3 },
   ],
   //elhadaf
   goalShape: [
       { x: 1, y: 1, color: 'G' },
       { x: 0, y: 1, color: 'G' },
       { x: 1, y: 2, color: 'G' },
   ],
   solution: ['u' ,'r','u','r','u','r',],
},

{    
    // willi temossonin
   characterBoxes: [
       { x: 1, y: 1, color: 'R' },
       { x: 1, y: 2, color: 'B' },
       { x: 1, y: 3, color: 'B' },
   ],
   // El 7odod
   borderBoxes: [
       { x: 0, y: 1 },
       { x: 1, y: 6 },
       { x: 3, y: 4 },
       { x: 4, y: 0 },
       { x: 5, y: 1 },
       { x: 6, y: 2 },
   ],
   //elhadaf
   goalShape: [
       { x: -1, y: 2, color: 'B' },
       { x: 0, y: 2, color: 'B' },
       { x: 1, y: 2, color: 'R' },
   ],
   solution: ['b' ,'r','u','l','b','l','b'],
},

{    
    // willi temossonin
   characterBoxes: [
       { x: 1, y: 1, color: 'R' },
       { x: 1, y: 3, color: 'R' },
       { x: 1, y: 5, color: 'B' },
       { x: 1, y: 6, color: 'B' },
   ],
   // El 7odod
   borderBoxes: [
       { x: 0, y: 5 },
       { x: 6, y: 1 },
       { x: 2, y: 6 },
       { x: 5, y: 0 },
       { x: 4, y: 3 },
       { x: 3, y: 5 },
   ],
   //elhadaf
   goalShape: [
       { x: -1, y: 1, color: 'B' },
       { x: 0, y: 1, color: 'R' },
       { x: 1, y: 1, color: 'R' },
       { x: 2, y: 1, color: 'B' },
   ],
   solution: ['u' ,'r','u','r','u','r',],
},

{    
    // willi temossonin
   characterBoxes: [
       { x: 1, y: 1, color: 'G' },
       { x: 1, y: 2, color: 'G' },
       { x: 1, y: 5, color: 'B' },
   ],
   // El 7odod
   borderBoxes: [
       { x: 2, y: 5 },
       { x: 3, y: 0 },
       { x: 4, y: 6 },
       { x: 1, y: 3 },
       { x: 5, y: 2 },
       { x: 6, y: 7 },
   ],
   //elhadaf
   goalShape: [
       { x: 1, y: 1, color: 'G' },
       { x: 1, y: 2, color: 'B' },
       { x: 1, y: 3, color: 'G' },
   ],
   solution: ['l' ,'b','r','b','r','u','r','b','u','r','b',],
},

{    
    // willi temossonin
   characterBoxes: [
       { x: 7, y: 0, color: 'B' },
       { x: 4, y: 2, color: 'B' },
       { x: 2, y: 4, color: 'B' },
   ],
   // El 7odod
   borderBoxes: [
    { x: 1, y: 5 },
    { x: 2, y: 2 },
    { x: 3, y: 3 },
    { x: 0, y: 4 },
    { x: 6, y: 1 },

   ],
   //elhadaf
   goalShape: [
       { x: 0,y:  1, color: 'B' },
       { x: 0, y: 2, color: 'B' },
       { x: 1, y: 2, color: 'B' },
   ],
   solution: ['b' ,'l','u','l','u','r','b', 'l'],
},


{    
    // willi temossonin
   characterBoxes: [
       { x: 0, y: 2, color: 'G' },
       { x: 6, y: 6, color: 'G' },
       { x: 4, y: 5, color: 'R' },
   ],
   // El 7odod
   borderBoxes: [
    { x: 2, y: 0 },
    { x: 3, y: 7 },
    { x: 4, y: 4 },
    { x: 5, y: 6 },
    { x: 7, y: 1 },
    { x: 0, y: 3 },

   ],
   //elhadaf
   goalShape: [
       { x: 0,y: 1, color: 'G' },
       { x: 0, y: 2, color: 'R' },
       { x: 1, y: 2, color: 'G' },
   ],
   solution: ['b' ,'r','b','l','u','b','l','b','l','u','l'],
},


{    
    // willi temossonin
   characterBoxes: [
       { x: 1, y: 3, color: 'G' },
       { x: 3, y: 6, color: 'G' },
       { x: 4, y: 3, color: 'G' },
   ],
   // El 7odod
   borderBoxes: [
    { x: 1, y: 4 },
    { x: 2, y: 3 },
    { x: 3, y: 1 },
    { x: 4, y: 2 },
    { x: 5, y: 5 },

   ],
   //elhadaf
   goalShape: [
       { x: -1, y: 2, color: 'G' },
       { x: 0, y: 2, color: 'G' },
       { x: 1, y: 2, color: 'G' },
   ],
   solution: ['l' ,'b','r','u','l','u','l'],
},


    {    
        // willi temossonin
       characterBoxes: [
           { x: 4, y: 2, color: 'G' },
           { x: 3, y: 6, color: 'Y' },
       ],
       // El 7odod
       borderBoxes: [
        { x: 1, y: 2 },
        { x: 2, y: 3 },
        { x: 4, y: 1 },
        { x: 3, y: 5 },
        { x: 1, y: 2 },
        { x: 7, y: 2 },

       ],
       //elhadaf
       goalShape: [
           { x: 0, y: 1, color: 'G' },
           { x: 0, y: 2, color: 'Y' },
       ],
       solution: ['r' ,'u','l','u','l','b','l' ,'b'],
   },
           

   {    
    // willi temossonin
   characterBoxes: [
       { x: 1, y: 1, color: 'R' },
       { x: 1, y: 2, color: 'B' },
       { x: 1, y: 3, color: 'B' },
       { x: 5, y: 6, color: 'B' }
   ],
   // El 7odod
   borderBoxes: [
       { x: 0, y: 0 },
       { x: 3, y: 3 },
       { x: 4, y: 5 },
       { x: 6, y: 3 },
       { x: 2, y: 5 },
   ],
   //elhadaf
   goalShape: [
       { x: 0, y: 0, color: 'B' },
       { x: 0, y: 1, color: 'B' },
       { x: 1, y: 2, color: 'R' },
       { x: 0, y: 2, color: 'B' }
   ],
   solution: ['b' ,'r','u','l','b','l','b'],
},





////////  ##END##  MY EDIT MOHAMED///////////////////////
  



{    

  	   // willi temossonin
        characterBoxes: [
            { x: 1, y: 1, color: 'B' },
            { x: 1, y: 2, color: 'B' },
            { x: 1, y: 3, color: 'B' },
            { x: 5, y: 6, color: 'B' }
        ],
        // El 7odod
        borderBoxes: [
            { x: 0, y: 0 },
            { x: 3, y: 3 },
            { x: 3, y: 0 },
            { x: 3, y: 3 },
            { x: 0, y: 3 },
            { x: 0, y: 6 },
            { x: 2, y: 1 },
            { x: 2, y: 2 },
            { x: 2, y: 3 },
            { x: 2, y: 4 },
            { x: 2, y: 6 },
            { x: 5, y: 3 },
            { x: 5, y: 4 },
            { x: 5, y: 3 },
            { x: 5, y: 4 },
        ],
        //elhadaf
        goalShape: [
            { x: 1, y: 0, color: 'B' },
            { x: 1, y: 1, color: 'B' },
            { x: 1, y: 2, color: 'B' },
            { x: 0, y: 2, color: 'B' }
        ],
        solution: ['d' ,'r','d','r','u','r','d'],
    },

    {   
        resolve: ['right' ,'up','left'],
        characterBoxes: [
            { x: 1, y: 1, color: 'R' },
            { x: 2, y: 1, color: 'G' }
        ],
        borderBoxes: [
            { x: 0, y: 0 },
            { x: 3, y: 3 },
        ],
        goalShape: [
            { x: 1, y: 1, color: 'G' },
            { x: 1, y: 2, color: 'R' }
        ]
    },
    {   
        resolve: ['right' ,'up','left'],
        characterBoxes: [
            { x: 1, y: 1, color: 'R' },
            { x: 4, y: 2, color: 'G' }
        ],
        borderBoxes: [
            { x: 0, y: 1 },
            { x: 0, y: 2 },
            { x: 0, y: 3 },
            { x: 0, y: 4 },
            { x: 0, y: 5 },
            { x: 0, y: 6 },
            { x: 2, y: 1 },
            { x: 2, y: 2 },
            { x: 2, y: 3 },
            { x: 2, y: 4 },
            { x: 2, y: 6 },
            { x: 1, y: 6 },
            { x: 2, y: 4 },
            { x: 6, y: 4 },
            { x: 5, y: 4 },
            { x: 5, y: 6 },
            { x: 5, y: 5 }
        ],
        goalShape: [
            { x: 1, y: 1, color: 'G' },
            { x: 1, y: 2, color: 'R' }
        ]
    },
    {   
        resolve: ['right' ,'up','left'],
        characterBoxes: [
            { x: 1, y: 1, color: 'R' },
            { x: 2, y: 1, color: 'G' }
        ],
        borderBoxes: [
            { x: 0, y: 0 },
            { x: 3, y: 3 },
        ],
        goalShape: [
            { x: 1, y: 1, color: 'G' },
            { x: 1, y: 2, color: 'R' }
        ]
    }
    // Level 2: L-Shape (Easy)
  
];

// Load levels and start the game
game.loadLevels(levels);
game.init();

// Handle swipe controls
let startX, startY;
canvas.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
});

canvas.addEventListener('touchend', (e) => {
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    const diffX = endX - startX;
    const diffY = endY - startY;

    if (Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX > 0) game.move('right');
        else game.move('left');
    } else {
        if (diffY > 0) game.move('down');
        else game.move('up');
    }
});

// For testing on desktop
document.addEventListener('keydown', (e) => {
    console.log(e.key)
    switch (e.key) {
        case 'ArrowUp': game.move('up'); break;
        case 'ArrowDown': game.move('down'); break;
        case 'ArrowLeft': game.move('left'); break;
        case 'ArrowRight': game.move('right'); break;
    }
});