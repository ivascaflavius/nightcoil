// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game constants
const gridSize = 20;
const tileCount = canvas.width / gridSize;

// Apple variants
const appleTypes = {
    red: { color: '#ff0000', points: 1, symbol: '🍎' },
    gold: { color: '#ffd700', points: 2, symbol: '💛' },
    purple: { color: '#9d4edd', points: 3, symbol: '💜' }
};

// Game variables
let snake = [{ x: 10, y: 10, progress: 0 }];
let apple = generateAppleWithType();
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') ? parseInt(localStorage.getItem('snakeHighScore')) : 0;
let gameRunning = true;
let gamePaused = false;
let startTime = Date.now();
let pausedTime = 0;
let particles = [];
let soundEnabled = localStorage.getItem('soundEnabled') !== 'false';
let darkThemeEnabled = localStorage.getItem('darkTheme') === 'true';

// Statistics
let statistics = {
    gamesPlayed: parseInt(localStorage.getItem('gamesPlayed') || '0'),
    totalApplesEaten: parseInt(localStorage.getItem('totalApplesEaten') || '0'),
    bestTime: parseInt(localStorage.getItem('bestTime') || '0')
};

// DOM elements
const scoreDisplay = document.getElementById('score');
const lengthDisplay = document.getElementById('length');
const highScoreDisplay = document.getElementById('highScore');
const timerDisplay = document.getElementById('timer');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const statsBtn = document.getElementById('statsBtn');
const gameOverModal = document.getElementById('gameOver');
const themeToggle = document.getElementById('themeToggle');
const soundToggle = document.getElementById('soundToggle');
const gamesPlayedDisplay = document.getElementById('gamesPlayed');
const totalApplesDisplay = document.getElementById('totalApples');
const bestTimeDisplay = document.getElementById('bestTime');
const extendedStats = document.querySelector('.extended-stats');
const infoToggle = document.getElementById('infoToggle');
const infoSidebar = document.getElementById('infoSidebar');

// Initialize
updateHighScoreDisplay();
updateTheme();
updateSoundIcon();
updateStatisticsDisplay();

// Event listeners
window.addEventListener('keydown', handleKeyPress);
pauseBtn.addEventListener('click', togglePause);
resetBtn.addEventListener('click', resetGame);
statsBtn.addEventListener('click', toggleStats);
themeToggle.addEventListener('click', toggleTheme);
soundToggle.addEventListener('click', toggleSound);
infoToggle.addEventListener('click', toggleInfo);

function handleKeyPress(e) {
    if (!gameRunning || gamePaused) return;
    
    const key = e.key ? e.key.toLowerCase() : '';
    const code = e.code || '';
    
    // Handle arrow keys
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

function toggleStats() {
    extendedStats.classList.toggle('hidden');
}

function toggleInfo() {
    infoSidebar.classList.toggle('hidden');
}

function toggleTheme() {
    darkThemeEnabled = !darkThemeEnabled;
    localStorage.setItem('darkTheme', darkThemeEnabled);
    updateTheme();
}

function updateTheme() {
    if (darkThemeEnabled) {
        document.body.classList.add('dark-theme');
        themeToggle.textContent = '☀️';
    } else {
        document.body.classList.remove('dark-theme');
        themeToggle.textContent = '🌙';
    }
}

function toggleSound() {
    soundEnabled = !soundEnabled;
    localStorage.setItem('soundEnabled', soundEnabled);
    updateSoundIcon();
}

function updateSoundIcon() {
    soundToggle.textContent = soundEnabled ? '🔊' : '🔇';
}

function playSound(type) {
    if (!soundEnabled) return;
    
    // Create simple beep sounds using Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    if (type === 'eat') {
        oscillator.frequency.value = 800;
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.1);
    } else if (type === 'die') {
        oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
        oscillator.frequency.linearRampToValueAtTime(100, audioContext.currentTime + 0.3);
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    }
}

function generateAppleWithType() {
    let newApple;
    let validPosition = false;
    const types = Object.keys(appleTypes);
    
    while (!validPosition) {
        newApple = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount),
            type: types[Math.floor(Math.random() * types.length)]
        };
        
        validPosition = !snake.some(segment => 
            segment.x === newApple.x && segment.y === newApple.y
        );
    }
    
    return newApple;
}

function getGameSpeed() {
    const baseSpeed = 150;
    const speedIncrease = 5;
    const minSpeed = 50;
    return Math.max(baseSpeed - (score * speedIncrease), minSpeed);
}

function createParticles(x, y, color) {
    const particleCount = 12;
    const angle = (Math.PI * 2) / particleCount;
    
    for (let i = 0; i < particleCount; i++) {
        const direction = angle * i;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(direction) * 3,
            vy: Math.sin(direction) * 3,
            color: color,
            life: 0.8,
            age: 0
        });
    }
}

function updateParticles() {
    particles = particles.filter(p => {
        p.age += 0.05;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.15; // gravity
        return p.age < p.life;
    });
}

function drawParticles() {
    particles.forEach(p => {
        const alpha = 1 - (p.age / p.life);
        ctx.fillStyle = p.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
    });
}

function update() {
    if (gamePaused) return;
    
    direction = nextDirection;
    
    // Smooth movement
    const head = snake[0];
    const newHead = {
        x: (head.x + direction.x + tileCount) % tileCount,
        y: (head.y + direction.y + tileCount) % tileCount,
        progress: 0
    };
    
    // Check collision with self
    if (snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        endGame();
        return;
    }
    
    snake.unshift(newHead);
    
    // Check if apple eaten
    if (newHead.x === apple.x && newHead.y === apple.y) {
        score += appleTypes[apple.type].points;
        statistics.totalApplesEaten++;
        playSound('eat');
        
        // Create particles
        createParticles(
            apple.x * gridSize + gridSize / 2,
            apple.y * gridSize + gridSize / 2,
            appleTypes[apple.type].color
        );
        
        scoreDisplay.textContent = score;
        lengthDisplay.textContent = snake.length;
        apple = generateAppleWithType();
    } else {
        snake.pop();
    }
}

function draw() {
    // Clear canvas
    const bgColor = darkThemeEnabled ? '#0a0a0a' : '#1a1a1a';
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    const gridColor = darkThemeEnabled ? '#222' : '#333';
    ctx.strokeStyle = gridColor;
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
    
    // Draw snake with gradient
    snake.forEach((segment, index) => {
        const isHead = index === 0;
        
        if (isHead) {
            // Draw head with gradient
            const gradient = ctx.createRadialGradient(
                segment.x * gridSize + gridSize / 2,
                segment.y * gridSize + gridSize / 2,
                0,
                segment.x * gridSize + gridSize / 2,
                segment.y * gridSize + gridSize / 2,
                gridSize / 2
            );
            gradient.addColorStop(0, '#00ff00');
            gradient.addColorStop(1, '#00aa00');
            ctx.fillStyle = gradient;
        } else {
            ctx.fillStyle = '#00cc00';
        }
        
        ctx.fillRect(
            segment.x * gridSize + 1,
            segment.y * gridSize + 1,
            gridSize - 2,
            gridSize - 2
        );
        
        // Border
        ctx.strokeStyle = '#00aa00';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
            segment.x * gridSize + 1,
            segment.y * gridSize + 1,
            gridSize - 2,
            gridSize - 2
        );
        
        // Eyes on head
        if (isHead) {
            ctx.fillStyle = '#000';
            const eyeSize = 2;
            const eyeOffsetX = direction.x !== 0 ? (direction.x > 0 ? 4 : -4) : 0;
            const eyeOffsetY = direction.y !== 0 ? (direction.y > 0 ? 4 : -4) : 0;
            
            ctx.fillRect(
                segment.x * gridSize + gridSize / 2 - 3 + eyeOffsetX,
                segment.y * gridSize + gridSize / 2 - 3 + eyeOffsetY,
                eyeSize,
                eyeSize
            );
            ctx.fillRect(
                segment.x * gridSize + gridSize / 2 + 1 + eyeOffsetX,
                segment.y * gridSize + gridSize / 2 - 3 + eyeOffsetY,
                eyeSize,
                eyeSize
            );
        }
    });
    
    // Draw apple
    const appleType = appleTypes[apple.type];
    
    // Apple glow
    ctx.shadowColor = appleType.color;
    ctx.shadowBlur = 15;
    
    // Draw apple circle
    ctx.fillStyle = appleType.color;
    ctx.beginPath();
    ctx.arc(
        apple.x * gridSize + gridSize / 2,
        apple.y * gridSize + gridSize / 2,
        gridSize / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Apple shine
    const shineGradient = ctx.createRadialGradient(
        apple.x * gridSize + gridSize / 3,
        apple.y * gridSize + gridSize / 3,
        0,
        apple.x * gridSize + gridSize / 2,
        apple.y * gridSize + gridSize / 2,
        gridSize / 2
    );
    shineGradient.addColorStop(0, 'rgba(255,255,255,0.4)');
    shineGradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shineGradient;
    ctx.beginPath();
    ctx.arc(
        apple.x * gridSize + gridSize / 2,
        apple.y * gridSize + gridSize / 2,
        gridSize / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    
    // Draw particles
    drawParticles();
}

function updateTimer() {
    if (!gameRunning || gamePaused) return;
    
    const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsedTime / 60);
    const seconds = elapsedTime % 60;
    
    timerDisplay.textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function resetGame() {
    snake = [{ x: 10, y: 10, progress: 0 }];
    apple = generateAppleWithType();
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    gameRunning = true;
    gamePaused = false;
    particles = [];
    startTime = Date.now();
    pausedTime = 0;
    pauseBtn.textContent = 'Pause';
    gameOverModal.classList.add('hidden');
    extendedStats.classList.add('hidden');
    scoreDisplay.textContent = '0';
    lengthDisplay.textContent = '1';
    timerDisplay.textContent = '00:00';
    gameLoop();
}

function updateHighScoreDisplay() {
    highScoreDisplay.textContent = highScore;
}

function updateStatisticsDisplay() {
    gamesPlayedDisplay.textContent = statistics.gamesPlayed;
    totalApplesDisplay.textContent = statistics.totalApplesEaten;
    
    const minutes = Math.floor(statistics.bestTime / 60);
    const seconds = statistics.bestTime % 60;
    bestTimeDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function endGame() {
    gameRunning = false;
    const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsedTime / 60);
    const seconds = elapsedTime % 60;
    
    playSound('die');
    createParticles(snake[0].x * gridSize + gridSize / 2, snake[0].y * gridSize + gridSize / 2, '#ff0000');
    
    // Update statistics
    statistics.gamesPlayed++;
    if (elapsedTime > statistics.bestTime) {
        statistics.bestTime = elapsedTime;
    }
    
    localStorage.setItem('gamesPlayed', statistics.gamesPlayed);
    localStorage.setItem('totalApplesEaten', statistics.totalApplesEaten);
    localStorage.setItem('bestTime', statistics.bestTime);
    updateStatisticsDisplay();
    
    // Update high score
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        updateHighScoreDisplay();
    }
    
    document.getElementById('finalScore').textContent = score;
    document.getElementById('finalLength').textContent = snake.length;
    document.getElementById('finalTime').textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    gameOverModal.classList.remove('hidden');
}

function gameLoop() {
    update();
    updateParticles();
    draw();
    
    if (gameRunning) {
        const speed = getGameSpeed();
        setTimeout(gameLoop, speed);
    }
}

// Start the game
gameLoop();

// Update timer
setInterval(updateTimer, 100);
