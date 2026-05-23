// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game constants
const gridSize = 20;
const tileCount = canvas.width / gridSize;

// Game variables
let snake = [{ x: 10, y: 10 }];
let apple = { x: 15, y: 15 };
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let score = 0;
let gameRunning = true;
let gamePaused = false;
let startTime = Date.now();
let pausedTime = 0;

// DOM elements
const scoreDisplay = document.getElementById('score');
const highScoreDisplay = document.getElementById('highScore');
const timerDisplay = document.getElementById('timer');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const gameOverModal = document.getElementById('gameOver');

// Load high score from localStorage
let highScore = localStorage.getItem('snakeHighScore') ? parseInt(localStorage.getItem('snakeHighScore')) : 0;
highScoreDisplay.textContent = highScore;

// Event listeners
window.addEventListener('keydown', handleKeyPress);
pauseBtn.addEventListener('click', togglePause);
resetBtn.addEventListener('click', resetGame);

function handleKeyPress(e) {
    if (!gameRunning || gamePaused) return;
    
    const key = e.key ? e.key.toLowerCase() : '';
    const code = e.code || '';
    
    // Handle arrow keys using both e.key and e.code for compatibility
    if (key === 'arrowup' || code === 'ArrowUp') {
        if (direction.y === 0) nextDirection = { x: 0, y: -1 };
        e.preventDefault();
        return;
    }
    if (key === 'arrowdown' || code === 'ArrowDown') {
        if (direction.y === 0) nextDirection = { x: 0, y: 1 };
        e.preventDefault();
        return;
    }
    if (key === 'arrowleft' || code === 'ArrowLeft') {
        if (direction.x === 0) nextDirection = { x: -1, y: 0 };
        e.preventDefault();
        return;
    }
    if (key === 'arrowright' || code === 'ArrowRight') {
        if (direction.x === 0) nextDirection = { x: 1, y: 0 };
        e.preventDefault();
        return;
    }
    
    // Handle WASD keys
    if (key === 'w') {
        if (direction.y === 0) nextDirection = { x: 0, y: -1 };
        e.preventDefault();
        return;
    }
    if (key === 's') {
        if (direction.y === 0) nextDirection = { x: 0, y: 1 };
        e.preventDefault();
        return;
    }
    if (key === 'a') {
        if (direction.x === 0) nextDirection = { x: -1, y: 0 };
        e.preventDefault();
        return;
    }
    if (key === 'd') {
        if (direction.x === 0) nextDirection = { x: 1, y: 0 };
        e.preventDefault();
        return;
    }
}

function togglePause() {
    if (!gameRunning) return;
    
    gamePaused = !gamePaused;
    pauseBtn.textContent = gamePaused ? 'Resume' : 'Pause';
    
    if (gamePaused) {
        pausedTime = Date.now();
    } else {
        startTime += Date.now() - pausedTime;
    }
}

function resetGame() {
    snake = [{ x: 10, y: 10 }];
    apple = generateApple();
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    gameRunning = true;
    gamePaused = false;
    startTime = Date.now();
    pausedTime = 0;
    pauseBtn.textContent = 'Pause';
    gameOverModal.classList.add('hidden');
    scoreDisplay.textContent = '0';
    timerDisplay.textContent = '00:00';
    gameLoop();
}

function generateApple() {
    let newApple;
    let validPosition = false;
    
    while (!validPosition) {
        newApple = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
        
        // Check if apple spawns on snake
        validPosition = !snake.some(segment => 
            segment.x === newApple.x && segment.y === newApple.y
        );
    }
    
    return newApple;
}

function getGameSpeed() {
    // Start at 150ms, decrease by 5ms per apple (minimum 50ms)
    const baseSpeed = 150;
    const speedIncrease = 5;
    const minSpeed = 50;
    
    const currentSpeed = Math.max(baseSpeed - (score * speedIncrease), minSpeed);
    return currentSpeed;
}

function update() {
    if (gamePaused) return;
    
    direction = nextDirection;
    
    // Calculate new head position
    const head = snake[0];
    const newHead = {
        x: (head.x + direction.x + tileCount) % tileCount,
        y: (head.y + direction.y + tileCount) % tileCount
    };
    
    // Check if snake hit itself
    if (snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        endGame();
        return;
    }
    
    // Add new head
    snake.unshift(newHead);
    
    // Check if apple was eaten
    if (newHead.x === apple.x && newHead.y === apple.y) {
        score++;
        scoreDisplay.textContent = score;
        apple = generateApple();
        // Snake grows (no need to pop tail)
    } else {
        // Remove tail if no apple eaten
        snake.pop();
    }
}

function draw() {
    // Clear canvas
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid (optional, helps with debugging)
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= tileCount; i++) {
        const pos = i * gridSize;
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(canvas.width, pos);
        ctx.stroke();
    }
    
    // Draw snake
    snake.forEach((segment, index) => {
        if (index === 0) {
            // Head - brighter color
            ctx.fillStyle = '#00ff00';
        } else {
            // Body - slightly darker
            ctx.fillStyle = '#00cc00';
        }
        
        ctx.fillRect(
            segment.x * gridSize + 1,
            segment.y * gridSize + 1,
            gridSize - 2,
            gridSize - 2
        );
        
        // Add border to segments for better visibility
        ctx.strokeStyle = '#00aa00';
        ctx.lineWidth = 1;
        ctx.strokeRect(
            segment.x * gridSize + 1,
            segment.y * gridSize + 1,
            gridSize - 2,
            gridSize - 2
        );
    });
    
    // Draw apple
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(
        apple.x * gridSize + gridSize / 2,
        apple.y * gridSize + gridSize / 2,
        gridSize / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

function updateTimer() {
    if (!gameRunning || gamePaused) return;
    
    const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsedTime / 60);
    const seconds = elapsedTime % 60;
    
    timerDisplay.textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function endGame() {
    gameRunning = false;
    const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsedTime / 60);
    const seconds = elapsedTime % 60;
    
    // Update high score if current score is higher
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        highScoreDisplay.textContent = highScore;
    }
    
    document.getElementById('finalScore').textContent = score;
    document.getElementById('finalTime').textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    gameOverModal.classList.remove('hidden');
}

function gameLoop() {
    update();
    draw();
    
    if (gameRunning) {
        const speed = getGameSpeed();
        setTimeout(gameLoop, speed);
    }
}

// Start the game
gameLoop();

// Update timer every second
setInterval(updateTimer, 100);
