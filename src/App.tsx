import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Zap,
  Settings,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

// Types
type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
type Position = { x: number; y: number };
type Difficulty = "easy" | "medium" | "hard";
type GameState = "menu" | "playing" | "paused" | "gameover";

// Constants
const GRID_SIZE = 20;
const DIFFICULTY_SPEEDS: Record<Difficulty, number> = {
  easy: 150,
  medium: 100,
  hard: 60,
};

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "Легко",
  medium: "Средне",
  hard: "Сложно",
};

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: "from-green-400 to-emerald-500",
  medium: "from-yellow-400 to-orange-500",
  hard: "from-red-400 to-rose-600",
};

// Helper functions
function getRandomPosition(gridSize: number, exclude: Position[]): Position {
  let pos: Position;
  do {
    pos = {
      x: Math.floor(Math.random() * gridSize),
      y: Math.floor(Math.random() * gridSize),
    };
  } while (exclude.some((p) => p.x === pos.x && p.y === pos.y));
  return pos;
}

function getHighScore(): number {
  try {
    return parseInt(localStorage.getItem("snake-high-score") || "0", 10);
  } catch {
    return 0;
  }
}

function setHighScore(score: number) {
  try {
    localStorage.setItem("snake-high-score", score.toString());
  } catch {
    // localStorage not available
  }
}

// Main App Component
export default function App() {
  const [gameState, setGameState] = useState<GameState>("menu");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 15, y: 10 });
  const [direction, setDirection] = useState<Direction>("RIGHT");
  const [score, setScore] = useState(0);
  const [highScore, setHighScoreState] = useState(getHighScore());
  const [showSettings, setShowSettings] = useState(false);
  const [isNewHighScore, setIsNewHighScore] = useState(false);

  const directionRef = useRef<Direction>(direction);
  const gameLoopRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastDirectionChangeRef = useRef<number>(0);

  // Keep directionRef in sync
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  // Initialize game
  const initGame = useCallback(() => {
    const initialSnake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    setSnake(initialSnake);
    setFood(getRandomPosition(GRID_SIZE, initialSnake));
    setDirection("RIGHT");
    directionRef.current = "RIGHT";
    setScore(0);
    setIsNewHighScore(false);
  }, []);

  // Start game
  const startGame = useCallback(() => {
    initGame();
    setGameState("playing");
  }, [initGame]);

  // Toggle pause
  const togglePause = useCallback(() => {
    setGameState((prev) => (prev === "playing" ? "paused" : prev === "paused" ? "playing" : prev));
  }, []);

  // Restart game
  const restartGame = useCallback(() => {
    initGame();
    setGameState("playing");
  }, [initGame]);

  // Game over
  const gameOver = useCallback(() => {
    setGameState("gameover");
    if (score > highScore) {
      setHighScoreState(score);
      setHighScore(score);
      setIsNewHighScore(true);
    }
  }, [score, highScore]);

  // Move snake
  const moveSnake = useCallback(() => {
    setSnake((prevSnake) => {
      const head = { ...prevSnake[0] };
      const currentDir = directionRef.current;

      switch (currentDir) {
        case "UP":
          head.y -= 1;
          break;
        case "DOWN":
          head.y += 1;
          break;
        case "LEFT":
          head.x -= 1;
          break;
        case "RIGHT":
          head.x += 1;
          break;
      }

      // Check wall collision
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        gameOver();
        return prevSnake;
      }

      // Check self collision
      if (prevSnake.some((segment) => segment.x === head.x && segment.y === head.y)) {
        gameOver();
        return prevSnake;
      }

      const newSnake = [head, ...prevSnake];

      // Check food collision
      if (head.x === food.x && head.y === food.y) {
        setScore((prev) => prev + (difficulty === "hard" ? 3 : difficulty === "medium" ? 2 : 1));
        setFood(getRandomPosition(GRID_SIZE, newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [food, difficulty, gameOver]);

  // Game loop
  useEffect(() => {
    if (gameState === "playing") {
      gameLoopRef.current = window.setInterval(moveSnake, DIFFICULTY_SPEEDS[difficulty]);
    } else {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
    }

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [gameState, moveSnake, difficulty]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now();
      if (now - lastDirectionChangeRef.current < 50) return;

      if (gameState === "menu" && (e.key === "Enter" || e.key === " ")) {
        startGame();
        return;
      }

      if (gameState === "gameover" && (e.key === "Enter" || e.key === " ")) {
        restartGame();
        return;
      }

      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        if (gameState === "playing" || gameState === "paused") {
          togglePause();
        }
        return;
      }

      if (gameState !== "playing") return;

      const currentDir = directionRef.current;
      let newDir: Direction | null = null;

      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
          if (currentDir !== "DOWN") newDir = "UP";
          break;
        case "ArrowDown":
        case "s":
        case "S":
          if (currentDir !== "UP") newDir = "DOWN";
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          if (currentDir !== "RIGHT") newDir = "LEFT";
          break;
        case "ArrowRight":
        case "d":
        case "D":
          if (currentDir !== "LEFT") newDir = "RIGHT";
          break;
      }

      if (newDir) {
        e.preventDefault();
        lastDirectionChangeRef.current = now;
        setDirection(newDir);
        directionRef.current = newDir;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gameState, startGame, restartGame, togglePause]);

  // Touch controls (swipe)
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStartRef.current || gameState !== "playing") return;

      const touch = e.changedTouches[0];
      const dx = touch.clientX - touchStartRef.current.x;
      const dy = touch.clientY - touchStartRef.current.y;
      const minSwipeDistance = 30;

      if (Math.abs(dx) < minSwipeDistance && Math.abs(dy) < minSwipeDistance) return;

      const currentDir = directionRef.current;
      let newDir: Direction | null = null;

      if (Math.abs(dx) > Math.abs(dy)) {
        // Horizontal swipe
        if (dx > 0 && currentDir !== "LEFT") newDir = "RIGHT";
        else if (dx < 0 && currentDir !== "RIGHT") newDir = "LEFT";
      } else {
        // Vertical swipe
        if (dy > 0 && currentDir !== "UP") newDir = "DOWN";
        else if (dy < 0 && currentDir !== "DOWN") newDir = "UP";
      }

      if (newDir) {
        setDirection(newDir);
        directionRef.current = newDir;
      }

      touchStartRef.current = null;
    },
    [gameState]
  );

  // Direction button handler
  const handleDirectionButton = useCallback(
    (newDir: Direction) => {
      if (gameState !== "playing") return;
      const currentDir = directionRef.current;
      const opposites: Record<Direction, Direction> = {
        UP: "DOWN",
        DOWN: "UP",
        LEFT: "RIGHT",
        RIGHT: "LEFT",
      };
      if (currentDir !== opposites[newDir]) {
        setDirection(newDir);
        directionRef.current = newDir;
      }
    },
    [gameState]
  );

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;

    // Clear canvas
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = "rgba(51, 65, 85, 0.3)";
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    // Draw snake
    snake.forEach((segment, index) => {
      const x = segment.x * cellSize;
      const y = segment.y * cellSize;
      const padding = 1;

      if (index === 0) {
        // Head
        const gradient = ctx.createRadialGradient(
          x + cellSize / 2,
          y + cellSize / 2,
          0,
          x + cellSize / 2,
          y + cellSize / 2,
          cellSize / 2
        );
        gradient.addColorStop(0, "#4ade80");
        gradient.addColorStop(1, "#16a34a");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x + padding, y + padding, cellSize - padding * 2, cellSize - padding * 2, 4);
        ctx.fill();

        // Eyes
        ctx.fillStyle = "#fff";
        const eyeSize = cellSize * 0.15;
        const eyeOffset = cellSize * 0.25;

        let eye1x = x + cellSize / 2 - eyeOffset;
        let eye1y = y + cellSize / 2 - eyeOffset;
        let eye2x = x + cellSize / 2 + eyeOffset;
        let eye2y = y + cellSize / 2 - eyeOffset;

        if (direction === "DOWN") {
          eye1y = y + cellSize / 2 + eyeOffset;
          eye2y = y + cellSize / 2 + eyeOffset;
        } else if (direction === "LEFT") {
          eye1x = x + cellSize / 2 - eyeOffset;
          eye1y = y + cellSize / 2 - eyeOffset;
          eye2x = x + cellSize / 2 - eyeOffset;
          eye2y = y + cellSize / 2 + eyeOffset;
        } else if (direction === "RIGHT") {
          eye1x = x + cellSize / 2 + eyeOffset;
          eye1y = y + cellSize / 2 - eyeOffset;
          eye2x = x + cellSize / 2 + eyeOffset;
          eye2y = y + cellSize / 2 + eyeOffset;
        }

        ctx.beginPath();
        ctx.arc(eye1x, eye1y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2x, eye2y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Body
        const alpha = 1 - (index / snake.length) * 0.4;
        ctx.fillStyle = `rgba(34, 197, 94, ${alpha})`;
        ctx.beginPath();
        ctx.roundRect(x + padding + 1, y + padding + 1, cellSize - (padding + 1) * 2, cellSize - (padding + 1) * 2, 3);
        ctx.fill();
      }
    });

    // Draw food
    const foodX = food.x * cellSize + cellSize / 2;
    const foodY = food.y * cellSize + cellSize / 2;
    const foodRadius = cellSize * 0.35;

    // Food glow
    const glowGradient = ctx.createRadialGradient(foodX, foodY, 0, foodX, foodY, cellSize * 0.6);
    glowGradient.addColorStop(0, "rgba(239, 68, 68, 0.3)");
    glowGradient.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(foodX, foodY, cellSize * 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Food body
    const foodGradient = ctx.createRadialGradient(foodX - 2, foodY - 2, 0, foodX, foodY, foodRadius);
    foodGradient.addColorStop(0, "#fca5a5");
    foodGradient.addColorStop(0.5, "#ef4444");
    foodGradient.addColorStop(1, "#b91c1c");
    ctx.fillStyle = foodGradient;
    ctx.beginPath();
    ctx.arc(foodX, foodY, foodRadius, 0, Math.PI * 2);
    ctx.fill();

    // Food shine
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.beginPath();
    ctx.arc(foodX - foodRadius * 0.3, foodY - foodRadius * 0.3, foodRadius * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }, [snake, food, direction]);

  // Responsive canvas size
  const [canvasSize, setCanvasSize] = useState(400);

  useEffect(() => {
    const updateSize = () => {
      const maxSize = Math.min(window.innerWidth - 32, window.innerHeight - 280, 500);
      setCanvasSize(Math.max(280, maxSize));
    };

    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-4 overflow-hidden">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="text-center mb-4"
      >
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-300 bg-clip-text text-transparent">
          🐍 Змейка
        </h1>
      </motion.div>

      {/* Score Panel */}
      <motion.div
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex items-center gap-4 md:gap-8 mb-4"
      >
        <div className="flex items-center gap-2 bg-slate-800/80 backdrop-blur-sm rounded-xl px-4 py-2 border border-slate-700/50">
          <Zap className="w-5 h-5 text-yellow-400" />
          <div>
            <div className="text-xs text-slate-400">Счёт</div>
            <div className="text-xl font-bold text-white">{score}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-slate-800/80 backdrop-blur-sm rounded-xl px-4 py-2 border border-slate-700/50">
          <Trophy className="w-5 h-5 text-amber-400" />
          <div>
            <div className="text-xs text-slate-400">Рекорд</div>
            <div className="text-xl font-bold text-amber-300">{highScore}</div>
          </div>
        </div>
      </motion.div>

      {/* Game Area */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="relative"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className={`rounded-2xl overflow-hidden border-2 border-slate-600/50 shadow-2xl ${gameState === "gameover" ? "animate-shake" : ""} ${gameState === "playing" ? "animate-pulse-glow" : ""}`}>
          <canvas
            ref={canvasRef}
            width={canvasSize}
            height={canvasSize}
            className="block"
            style={{ width: canvasSize, height: canvasSize }}
          />
        </div>

        {/* Menu Overlay */}
        <AnimatePresence>
          {gameState === "menu" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm rounded-2xl"
            >
              <div className="text-center p-6 animate-fadeIn">
                <div className="text-5xl mb-4">🐍</div>
                <h2 className="text-2xl font-bold text-white mb-2">Змейка</h2>
                <p className="text-slate-400 text-sm mb-6">Выберите сложность и начните игру</p>

                {/* Difficulty Selection */}
                <div className="flex gap-2 mb-6 justify-center">
                  {(["easy", "medium", "hard"] as Difficulty[]).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                        difficulty === diff
                          ? `bg-gradient-to-r ${DIFFICULTY_COLORS[diff]} text-white shadow-lg scale-105`
                          : "bg-slate-700/50 text-slate-300 hover:bg-slate-600/50"
                      }`}
                    >
                      {DIFFICULTY_LABELS[diff]}
                    </button>
                  ))}
                </div>

                <button
                  onClick={startGame}
                  className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl shadow-lg hover:shadow-green-500/30 hover:scale-105 transition-all active:scale-95"
                >
                  <Play className="w-5 h-5 inline-block mr-2" />
                  Начать игру
                </button>

                <p className="text-slate-500 text-xs mt-4">
                  WASD / Стрелки / Свайп
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pause Overlay */}
        <AnimatePresence>
          {gameState === "paused" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm rounded-2xl"
            >
              <div className="text-center animate-fadeIn">
                <Pause className="w-16 h-16 text-white/80 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-white mb-4">Пауза</h2>
                <button
                  onClick={togglePause}
                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold rounded-xl shadow-lg hover:scale-105 transition-all active:scale-95"
                >
                  <Play className="w-5 h-5 inline-block mr-2" />
                  Продолжить
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game Over Overlay */}
        <AnimatePresence>
          {gameState === "gameover" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm rounded-2xl"
            >
              <div className="text-center p-6 animate-slideUp">
                <div className="text-4xl mb-2">{isNewHighScore ? "🏆" : "💀"}</div>
                <h2 className="text-2xl font-bold text-white mb-1">
                  {isNewHighScore ? "Новый рекорд!" : "Игра окончена"}
                </h2>
                <p className="text-3xl font-bold text-green-400 mb-1">{score}</p>
                <p className="text-slate-400 text-sm mb-6">очков</p>

                {/* Difficulty Selection */}
                <div className="flex gap-2 mb-4 justify-center">
                  {(["easy", "medium", "hard"] as Difficulty[]).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-all ${
                        difficulty === diff
                          ? `bg-gradient-to-r ${DIFFICULTY_COLORS[diff]} text-white shadow-lg`
                          : "bg-slate-700/50 text-slate-300 hover:bg-slate-600/50"
                      }`}
                    >
                      {DIFFICULTY_LABELS[diff]}
                    </button>
                  ))}
                </div>

                <button
                  onClick={restartGame}
                  className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl shadow-lg hover:scale-105 transition-all active:scale-95"
                >
                  <RotateCcw className="w-5 h-5 inline-block mr-2" />
                  Играть снова
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Controls */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-4 flex flex-col items-center gap-2"
      >
        {/* Action Buttons */}
        <div className="flex gap-3 mb-2">
          {gameState === "playing" && (
            <button
              onClick={togglePause}
              className="p-3 bg-slate-700/80 rounded-xl text-white hover:bg-slate-600 transition-all active:scale-90 border border-slate-600/50"
              title="Пауза (Esc)"
            >
              <Pause className="w-5 h-5" />
            </button>
          )}
          {(gameState === "playing" || gameState === "paused") && (
            <button
              onClick={restartGame}
              className="p-3 bg-slate-700/80 rounded-xl text-white hover:bg-slate-600 transition-all active:scale-90 border border-slate-600/50"
              title="Перезапуск"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-3 rounded-xl text-white transition-all active:scale-90 border ${
              showSettings
                ? "bg-blue-600/80 border-blue-500/50"
                : "bg-slate-700/80 hover:bg-slate-600 border-slate-600/50"
            }`}
            title="Настройки"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* D-Pad for mobile */}
        <div className="grid grid-cols-3 gap-1 md:hidden">
          <div />
          <button
            onTouchStart={(e) => { e.preventDefault(); handleDirectionButton("UP"); }}
            className="p-4 bg-slate-700/80 rounded-xl text-white active:bg-slate-500 transition-all active:scale-90 border border-slate-600/50 flex items-center justify-center"
          >
            <ChevronUp className="w-6 h-6" />
          </button>
          <div />
          <button
            onTouchStart={(e) => { e.preventDefault(); handleDirectionButton("LEFT"); }}
            className="p-4 bg-slate-700/80 rounded-xl text-white active:bg-slate-500 transition-all active:scale-90 border border-slate-600/50 flex items-center justify-center"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onTouchStart={(e) => { e.preventDefault(); handleDirectionButton("DOWN"); }}
            className="p-4 bg-slate-700/80 rounded-xl text-white active:bg-slate-500 transition-all active:scale-90 border border-slate-600/50 flex items-center justify-center"
          >
            <ChevronDown className="w-6 h-6" />
          </button>
          <button
            onTouchStart={(e) => { e.preventDefault(); handleDirectionButton("RIGHT"); }}
            className="p-4 bg-slate-700/80 rounded-xl text-white active:bg-slate-500 transition-all active:scale-90 border border-slate-600/50 flex items-center justify-center"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </motion.div>

      {/* Settings Panel */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mt-4 bg-slate-800/90 backdrop-blur-sm rounded-xl p-4 border border-slate-700/50 max-w-xs w-full"
          >
            <h3 className="text-white font-bold mb-3 text-center">Настройки</h3>
            <div className="space-y-3">
              <div>
                <label className="text-slate-400 text-sm block mb-1">Сложность</label>
                <div className="flex gap-2">
                  {(["easy", "medium", "hard"] as Difficulty[]).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`flex-1 px-3 py-2 rounded-lg font-medium text-sm transition-all ${
                        difficulty === diff
                          ? `bg-gradient-to-r ${DIFFICULTY_COLORS[diff]} text-white shadow-lg`
                          : "bg-slate-700/50 text-slate-300 hover:bg-slate-600/50"
                      }`}
                    >
                      {DIFFICULTY_LABELS[diff]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-center">
                <button
                  onClick={() => {
                    setHighScoreState(0);
                    setHighScore(0);
                  }}
                  className="text-red-400 text-sm hover:text-red-300 transition-colors"
                >
                  Сбросить рекорд
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer hint */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-slate-600 text-xs mt-4 text-center hidden md:block"
      >
        Управление: WASD / Стрелки | Пауза: Esc / P
      </motion.p>
    </div>
  );
}
