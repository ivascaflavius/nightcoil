# 🐍 Snake Game

A classic snake game built with vanilla HTML, CSS, and JavaScript. Eat apples to grow, avoid hitting yourself, and try to beat your high score!

## 🎮 Play Now

1. **Clone or download** this repository
2. Open [index.html](./index.html) in your web browser
3. Start playing!
4. Or play it online: [GitHub Pages](https://ivascaflavius.github.io/snake/)

## 📋 Game Rules

- **Objective**: Grow your snake and score as many points as possible
- **Scoring**: Earn points by eating apples
  - Red Apple 🍎: 1 point
  - Gold Apple 💛: 2 points
  - Purple Apple 💜: 3 points
- **Growth**: Your snake grows longer every time you eat an apple
- **Speed**: The game gets progressively faster as you eat more apples
  - Starts at 150ms per move
  - Increases by 5ms per apple eaten
  - Caps at 50ms for maximum difficulty
- **Game Over**: You lose if your snake collides with itself
- **High Score**: Your best score is saved locally and persists across sessions
- **Statistics**: Track total apples eaten, games played, and best time survived

## 🕹️ How to Play

### Controls
- **Arrow Keys** or **WASD** to move the snake
- **Space Bar** or **Pause Button** to pause/resume the game
- **Reset Button** to start a new game
- **Stats Button** to view detailed statistics
- **Theme Button** (🌙/☀️) to toggle dark mode
- **Sound Button** (🔊/🔇) to toggle sound effects

### Gameplay
1. The snake starts in the middle of the board moving right
2. Guide it toward the apples using your controls
3. Different colored apples award different points:
   - Red 🍎 = 1 point
   - Gold 💛 = 2 points  
   - Purple 💜 = 3 points
4. Each apple eaten increases your score and makes the snake grow
5. Avoid running into your own body - that's game over!
6. The longer you survive, the faster the game becomes

## 📊 Features

- ✅ **Apple Variants** - Three types of apples with different point values and colors
- ✅ **Dynamic Difficulty** - Speed increases with score for progressive challenge
- ✅ **Particle Effects** - Colorful burst effects when eating apples or dying
- ✅ **Sound Effects** - Optional audio feedback for eating and dying (toggle on/off)
- ✅ **Dark Theme** - Beautiful dark mode enabled by default with smooth theme transitions
- ✅ **Detailed Statistics** - Track games played, total apples eaten, and best time
- ✅ **High Score Persistence** - Your best score is saved between sessions
- ✅ **Snake Eyes** - Animated eyes on the snake head that follow its direction
- ✅ **Visual Polish** - Gradient effects, glowing apples, smooth animations
- ✅ **Score Tracking** - Real-time score, snake length, and timer displays
- ✅ **Pause/Resume** - Pause anytime to take a break
- ✅ **Cross-browser Compatible** - Works on Safari, Chrome, Firefox, and more
- ✅ **Mobile-Friendly** - Responsive layout that adapts to mobile, tablet, and large screens

## 🚀 How to Run

Since this project uses vanilla HTML/CSS/JavaScript with no build dependencies:

1. Clone this repository: `git clone https://github.com/your-username/snake.git`
2. Navigate to the folder
3. Open `index.html` in your web browser
4. Start playing!
5. Or visit the live version: [https://ivascaflavius.github.io/snake/](https://ivascaflavius.github.io/snake/)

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
