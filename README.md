# 🐍 Snake Game

A classic snake game built with vanilla HTML, CSS, and JavaScript. Eat apples to grow, avoid hitting yourself, and try to beat your high score!

## 🎮 Play Now

1. **Clone or download** this repository
2. Open [index.html](./index.html) in your web browser
3. Start playing!

## 📋 Game Rules

- **Objective**: Grow your snake and score as many points as possible
- **Scoring**: Earn 1 point for each apple you eat
- **Growth**: Your snake grows longer every time you eat an apple
- **Speed**: The game gets progressively faster as you eat more apples
  - Starts at 150ms per move
  - Increases by 5ms per apple eaten
  - Caps at 50ms for maximum difficulty
- **Game Over**: You lose if your snake collides with itself
- **High Score**: Your best score is saved locally and persists across sessions

## 🕹️ How to Play

### Controls
- **Arrow Keys** or **WASD** to move the snake
- **Pause Button** to pause/resume the game
- **Reset Button** to start a new game

### Gameplay
1. The snake starts in the middle of the board moving right
2. Guide it toward the red apples using your controls
3. Each apple eaten increases your score and makes the snake grow
4. Avoid running into your own body - that's game over!
5. The longer you survive, the faster the game becomes

## 📊 Features

- ✅ Score tracking with high score persistence
- ✅ Real-time timer showing elapsed gameplay
- ✅ Progressive difficulty (speed increases with score)
- ✅ Pause/Resume functionality
- ✅ Reset game anytime
- ✅ Responsive design with beautiful UI
- ✅ Cross-browser compatible (works on Safari, Chrome, Firefox, etc.)
- ✅ Mobile-friendly controls

## 🚀 How to Run

Since this project uses vanilla HTML/CSS/JavaScript with no build dependencies:

1. Clone this repository: `git clone https://github.com/your-username/snake.git`
2. Navigate to the folder
3. Open `index.html` in your web browser
4. Start playing!

**That's it!** No installation, no build tools, no dependencies needed.

## 📁 Project Structure

```
snake/
├── index.html      # Game HTML structure and UI
├── styles.css      # Game styling and animations
├── script.js       # Game logic and mechanics
└── README.md       # This file
```

## 🎨 Technical Details

- **Canvas**: 400x400px game board with 20x20 grid
- **Game Loop**: Dynamic frame rate based on difficulty
- **Storage**: Uses browser localStorage for high score persistence
- **Events**: Window-based keyboard listeners for better browser compatibility

## 🛠️ Local Development

1. Clone the repository
2. Open `index.html` in your web browser
3. Start playing!

No build tools or dependencies required - it's pure vanilla JavaScript!

## 📝 License

Feel free to fork, modify, and share this game!

---

**Have fun playing! 🎮** Try to beat your high score! 🏆
