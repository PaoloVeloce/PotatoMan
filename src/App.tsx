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
type GameState = "menu" | "playing" | "paused" | "gameover" | "win";

// Constants
const GRID_SIZE = 20;
const MAX_POTATOES = 100;
const DIFFICULTY_SPEEDS: Record<Difficulty, number> = {
  easy: 160,
  medium: 110,
  hard: 70,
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

function setHighScoreStorage(score: number) {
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
  const [potatoesCollected, setPotatoesCollected] = useState(0);
  const [highScore, setHighScoreState] = useState(getHighScore());
  const [showSettings, setShowSettings] = useState(false);
  const [isNewHighScore, setIsNewHighScore] = useState(false);

  const directionRef = useRef<Direction>(direction);
  const gameLoopRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastDirectionChangeRef = useRef<number>(0);
  const animFrameRef = useRef<number>(0);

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
    setPotatoesCollected(0);
    setIsNewHighScore(false);
  }, []);

  // Start game
  const startGame = useCallback(() => {
    initGame();
    setGameState("playing");
  }, [initGame]);

  // Toggle pause
  const togglePause = useCallback(() => {
    setGameState((prev) =>
      prev === "playing" ? "paused" : prev === "paused" ? "playing" : prev
    );
  }, []);

  // Restart game
  const restartGame = useCallback(() => {
    initGame();
    setGameState("playing");
  }, [initGame]);

  // Game over
  const handleGameOver = useCallback(() => {
    setGameState("gameover");
    if (score > highScore) {
      setHighScoreState(score);
      setHighScoreStorage(score);
      setIsNewHighScore(true);
    }
  }, [score, highScore]);

  // Win!
  const handleWin = useCallback(() => {
    setGameState("win");
    if (score > highScore) {
      setHighScoreState(score);
      setHighScoreStorage(score);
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
      if (
        head.x < 0 ||
        head.x >= GRID_SIZE ||
        head.y < 0 ||
        head.y >= GRID_SIZE
      ) {
        handleGameOver();
        return prevSnake;
      }

      // Check self collision
      if (
        prevSnake.some(
          (segment) => segment.x === head.x && segment.y === head.y
        )
      ) {
        handleGameOver();
        return prevSnake;
      }

      const newSnake = [head, ...prevSnake];

      // Check food collision
      if (head.x === food.x && head.y === food.y) {
        const points = difficulty === "hard" ? 3 : difficulty === "medium" ? 2 : 1;
        setScore((prev) => prev + points);
        setPotatoesCollected((prev) => {
          const newCount = prev + 1;
          if (newCount >= MAX_POTATOES) {
            // Will trigger win on next render
            setTimeout(() => handleWin(), 0);
          }
          return newCount;
        });
        setFood(getRandomPosition(GRID_SIZE, newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [food, difficulty, handleGameOver, handleWin]);

  // Game loop
  useEffect(() => {
    if (gameState === "playing") {
      gameLoopRef.current = window.setInterval(
        moveSnake,
        DIFFICULTY_SPEEDS[difficulty]
      );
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

      if (
        gameState === "gameover" &&
        (e.key === "Enter" || e.key === " ")
      ) {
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

      if (
        Math.abs(dx) < minSwipeDistance &&
        Math.abs(dy) < minSwipeDistance
      )
        return;

      const currentDir = directionRef.current;
      let newDir: Direction | null = null;

      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0 && currentDir !== "LEFT") newDir = "RIGHT";
        else if (dx < 0 && currentDir !== "RIGHT") newDir = "LEFT";
      } else {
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
    animFrameRef.current++;

    // Clear canvas - earthy ground
    const bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGradient.addColorStop(0, "#2d1b0e");
    bgGradient.addColorStop(1, "#1a0f06");
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw subtle grid (dirt texture)
    ctx.strokeStyle = "rgba(139, 90, 43, 0.15)";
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

    // Draw some dirt spots for texture
    ctx.fillStyle = "rgba(101, 67, 33, 0.2)";
    for (let i = 0; i < 30; i++) {
      const sx = ((i * 137) % canvas.width);
      const sy = ((i * 251) % canvas.height);
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw snake body (crawling person segments)
    snake.forEach((segment, index) => {
      const x = segment.x * cellSize;
      const y = segment.y * cellSize;
      const padding = 1;

      if (index === 0) {
        // HEAD - person's head with face
        const cx = x + cellSize / 2;
        const cy = y + cellSize / 2;
        const headRadius = cellSize * 0.4;

        // Head (skin color)
        const headGradient = ctx.createRadialGradient(
          cx - 2, cy - 2, 0, cx, cy, headRadius
        );
        headGradient.addColorStop(0, "#fdd9b5");
        headGradient.addColorStop(1, "#d4a574");
        ctx.fillStyle = headGradient;
        ctx.beginPath();
        ctx.arc(cx, cy, headRadius, 0, Math.PI * 2);
        ctx.fill();

        // Hair
        ctx.fillStyle = "#4a2c17";
        ctx.beginPath();
        if (direction === "UP") {
          ctx.arc(cx, cy - headRadius * 0.2, headRadius * 0.9, Math.PI, 0);
        } else if (direction === "DOWN") {
          ctx.arc(cx, cy + headRadius * 0.2, headRadius * 0.9, 0, Math.PI);
        } else if (direction === "LEFT") {
          ctx.arc(cx - headRadius * 0.2, cy, headRadius * 0.9, -Math.PI / 2, Math.PI / 2);
        } else {
          ctx.arc(cx + headRadius * 0.2, cy, headRadius * 0.9, Math.PI / 2, -Math.PI / 2);
        }
        ctx.fill();

        // Eyes
        ctx.fillStyle = "#fff";
        const eyeSize = cellSize * 0.1;
        const eyeOffset = cellSize * 0.15;
        let eye1x = cx - eyeOffset;
        let eye1y = cy - eyeOffset * 0.3;
        let eye2x = cx + eyeOffset;
        let eye2y = cy - eyeOffset * 0.3;

        if (direction === "DOWN") {
          eye1y = cy + eyeOffset * 0.3;
          eye2y = cy + eyeOffset * 0.3;
        } else if (direction === "LEFT") {
          eye1x = cx - eyeOffset * 0.3;
          eye1y = cy - eyeOffset;
          eye2x = cx - eyeOffset * 0.3;
          eye2y = cy + eyeOffset;
        } else if (direction === "RIGHT") {
          eye1x = cx + eyeOffset * 0.3;
          eye1y = cy - eyeOffset;
          eye2x = cx + eyeOffset * 0.3;
          eye2y = cy + eyeOffset;
        }

        ctx.beginPath();
        ctx.arc(eye1x, eye1y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2x, eye2y, eyeSize, 0, Math.PI * 2);
        ctx.fill();

        // Pupils
        ctx.fillStyle = "#2c1810";
        ctx.beginPath();
        ctx.arc(eye1x, eye1y, eyeSize * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2x, eye2y, eyeSize * 0.5, 0, Math.PI * 2);
        ctx.fill();

      } else {
        // BODY segments - alternating red shirt and green pants
        const isShirt = index <= Math.ceil(snake.length * 0.5);
        const cx = x + cellSize / 2;
        const cy = y + cellSize / 2;
        const segSize = cellSize * 0.38;

        if (isShirt) {
          // Red shirt
          const alpha = 1 - (index / snake.length) * 0.3;
          const shirtGradient = ctx.createRadialGradient(
            cx - 2, cy - 2, 0, cx, cy, segSize
          );
          shirtGradient.addColorStop(0, `rgba(239, 68, 68, ${alpha})`);
          shirtGradient.addColorStop(1, `rgba(185, 28, 28, ${alpha})`);
          ctx.fillStyle = shirtGradient;
        } else {
          // Green pants
          const alpha = 1 - (index / snake.length) * 0.3;
          const pantsGradient = ctx.createRadialGradient(
            cx - 2, cy - 2, 0, cx, cy, segSize
          );
          pantsGradient.addColorStop(0, `rgba(34, 197, 94, ${alpha})`);
          pantsGradient.addColorStop(1, `rgba(21, 128, 61, ${alpha})`);
          ctx.fillStyle = pantsGradient;
        }

        // Draw body segment as rounded shape
        ctx.beginPath();
        ctx.roundRect(
          x + padding + 2,
          y + padding + 2,
          cellSize - (padding + 2) * 2,
          cellSize - (padding + 2) * 2,
          cellSize * 0.25
        );
        ctx.fill();

        // Add small detail lines for clothing
        if (isShirt && index === 1) {
          // Collar detail
          ctx.strokeStyle = "rgba(153, 27, 27, 0.5)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - segSize * 0.3, cy);
          ctx.lineTo(cx + segSize * 0.3, cy);
          ctx.stroke();
        }
      }
    });

    // Draw potato (food)
    const potatoX = food.x * cellSize + cellSize / 2;
    const potatoY = food.y * cellSize + cellSize / 2;
    const potatoRadiusX = cellSize * 0.38;
    const potatoRadiusY = cellSize * 0.3;

    // Potato shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.beginPath();
    ctx.ellipse(potatoX + 1, potatoY + 2, potatoRadiusX, potatoRadiusY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Potato body
    const potatoGradient = ctx.createRadialGradient(
      potatoX - 3, potatoY - 3, 0, potatoX, potatoY, potatoRadiusX
    );
    potatoGradient.addColorStop(0, "#d4a556");
    potatoGradient.addColorStop(0.4, "#b8860b");
    potatoGradient.addColorStop(1, "#8b6914");
    ctx.fillStyle = potatoGradient;
    ctx.beginPath();
    ctx.ellipse(potatoX, potatoY, potatoRadiusX, potatoRadiusY, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Potato spots (eyes)
    ctx.fillStyle = "rgba(80, 50, 10, 0.6)";
    const spots = [
      { dx: -4, dy: -2, r: 1.5 },
      { dx: 5, dy: 3, r: 1.2 },
      { dx: -2, dy: 5, r: 1 },
      { dx: 7, dy: -3, r: 1.3 },
    ];
    spots.forEach((spot) => {
      ctx.beginPath();
      ctx.arc(potatoX + spot.dx, potatoY + spot.dy, spot.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Potato shine
    ctx.fillStyle = "rgba(255, 255, 200, 0.3)";
    ctx.beginPath();
    ctx.ellipse(
      potatoX - potatoRadiusX * 0.3,
      potatoY - potatoRadiusY * 0.3,
      potatoRadiusX * 0.2,
      potatoRadiusY * 0.15,
      -0.5,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Draw sack/bag in corner showing progress
    drawSack(ctx, canvas.width, cellSize);

  }, [snake, food, direction, potatoesCollected]);

  // Draw sack function
  const drawSack = (
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    cellSize: number
  ) => {
    const sackX = canvasWidth - cellSize * 2.5;
    const sackY = cellSize * 0.5;
    const sackWidth = cellSize * 2;
    const sackHeight = cellSize * 2.2;
    const fillRatio = potatoesCollected / MAX_POTATOES;

    // Sack body
    ctx.fillStyle = "rgba(139, 90, 43, 0.8)";
    ctx.beginPath();
    ctx.moveTo(sackX, sackY + sackHeight * 0.2);
    ctx.quadraticCurveTo(sackX - sackWidth * 0.1, sackY + sackHeight, sackX + sackWidth * 0.5, sackY + sackHeight);
    ctx.quadraticCurveTo(sackX + sackWidth * 1.1, sackY + sackHeight, sackX + sackWidth, sackY + sackHeight * 0.2);
    ctx.closePath();
    ctx.fill();

    // Sack top (neck)
    ctx.fillStyle = "rgba(120, 78, 37, 0.9)";
    ctx.beginPath();
    ctx.moveTo(sackX + sackWidth * 0.2, sackY + sackHeight * 0.2);
    ctx.quadraticCurveTo(sackX + sackWidth * 0.5, sackY - sackHeight * 0.05, sackX + sackWidth * 0.8, sackY + sackHeight * 0.2);
    ctx.closePath();
    ctx.fill();

    // Sack tie
    ctx.strokeStyle = "#8b4513";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sackX + sackWidth * 0.3, sackY + sackHeight * 0.15);
    ctx.lineTo(sackX + sackWidth * 0.7, sackY + sackHeight * 0.15);
    ctx.stroke();

    // Fill level (potatoes inside)
    if (fillRatio > 0) {
      const fillHeight = sackHeight * 0.7 * fillRatio;
      const fillY = sackY + sackHeight - fillHeight;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sackX, sackY + sackHeight * 0.2);
      ctx.quadraticCurveTo(sackX - sackWidth * 0.1, sackY + sackHeight, sackX + sackWidth * 0.5, sackY + sackHeight);
      ctx.quadraticCurveTo(sackX + sackWidth * 1.1, sackY + sackHeight, sackX + sackWidth, sackY + sackHeight * 0.2);
      ctx.closePath();
      ctx.clip();

      // Fill with potato color
      const fillGradient = ctx.createLinearGradient(sackX, fillY, sackX, sackY + sackHeight);
      fillGradient.addColorStop(0, "#d4a556");
      fillGradient.addColorStop(1, "#8b6914");
      ctx.fillStyle = fillGradient;
      ctx.fillRect(sackX - 5, fillY, sackWidth + 10, fillHeight + 5);

      // Mini potatoes on top of fill
      if (fillRatio > 0.1) {
        ctx.fillStyle = "#b8860b";
        for (let i = 0; i < Math.min(5, Math.ceil(fillRatio * 5)); i++) {
          const px = sackX + sackWidth * 0.2 + (i * sackWidth * 0.15);
          const py = fillY + 3;
          ctx.beginPath();
          ctx.ellipse(px, py, 3, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    // Counter text
    ctx.fillStyle = "#fff";
    ctx.font = `bold ${cellSize * 0.4}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText(`${potatoesCollected}/${MAX_POTATOES}`, sackX + sackWidth / 2, sackY + sackHeight + cellSize * 0.5);

    // Label
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.font = `${cellSize * 0.25}px Arial`;
    ctx.fillText("Мешок", sackX + sackWidth / 2, sackY + sackHeight + cellSize * 0.85);
  };

  // Responsive canvas size
  const [canvasSize, setCanvasSize] = useState(400);

  useEffect(() => {
    const updateSize = () => {
      const maxSize = Math.min(
        window.innerWidth - 32,
        window.innerHeight - 300,
        500
      );
      setCanvasSize(Math.max(280, maxSize));
    };

    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-950 via-stone-900 to-amber-950 flex flex-col items-center justify-center p-4 overflow-hidden">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="text-center mb-3"
      >
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-yellow-300 to-amber-400 bg-clip-text text-transparent">
          🥔 Картофелеман
        </h1>
        <p className="text-amber-200/60 text-sm mt-1">Собери 100 картофелин!</p>
      </motion.div>

      {/* Score Panel */}
      <motion.div
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex items-center gap-3 md:gap-6 mb-3"
      >
        <div className="flex items-center gap-2 bg-stone-800/80 backdrop-blur-sm rounded-xl px-3 py-2 border border-amber-800/30">
          <Zap className="w-5 h-5 text-yellow-400" />
          <div>
            <div className="text-xs text-stone-400">Счёт</div>
            <div className="text-lg font-bold text-white">{score}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-stone-800/80 backdrop-blur-sm rounded-xl px-3 py-2 border border-amber-800/30">
          <span className="text-lg">🥔</span>
          <div>
            <div className="text-xs text-stone-400">Картошка</div>
            <div className="text-lg font-bold text-amber-300">
              {potatoesCollected}/{MAX_POTATOES}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-stone-800/80 backdrop-blur-sm rounded-xl px-3 py-2 border border-amber-800/30">
          <Trophy className="w-5 h-5 text-amber-400" />
          <div>
            <div className="text-xs text-stone-400">Рекорд</div>
            <div className="text-lg font-bold text-amber-300">{highScore}</div>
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
        <div
          className={`rounded-2xl overflow-hidden border-2 border-amber-700/40 shadow-2xl shadow-amber-900/20 ${
            gameState === "gameover" ? "animate-shake" : ""
          }`}
        >
          <canvas
            ref={canvasRef}
            width={canvasSize}
            height={canvasSize}
            className="block"
            style={{ width: canvasSize, height: canvasSize }}
          />
        </div>

        {/* Progress bar */}
        <div className="mt-2 w-full bg-stone-800/80 rounded-full h-3 border border-amber-800/30 overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${(potatoesCollected / MAX_POTATOES) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Menu Overlay */}
        <AnimatePresence>
          {gameState === "menu" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-stone-900/85 backdrop-blur-sm rounded-2xl"
            >
              <div className="text-center p-6 animate-fadeIn">
                <div className="text-5xl mb-3">🥔🧑</div>
                <h2 className="text-2xl font-bold text-white mb-1">
                  Картофелеман
                </h2>
                <p className="text-amber-200/70 text-sm mb-5">
                  Помоги собрать 100 картофелин в мешок!
                </p>

                {/* Difficulty Selection */}
                <div className="flex gap-2 mb-5 justify-center">
                  {(["easy", "medium", "hard"] as Difficulty[]).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                        difficulty === diff
                          ? `bg-gradient-to-r ${DIFFICULTY_COLORS[diff]} text-white shadow-lg scale-105`
                          : "bg-stone-700/50 text-stone-300 hover:bg-stone-600/50"
                      }`}
                    >
                      {DIFFICULTY_LABELS[diff]}
                    </button>
                  ))}
                </div>

                <button
                  onClick={startGame}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-yellow-600 text-white font-bold rounded-xl shadow-lg hover:shadow-amber-500/30 hover:scale-105 transition-all active:scale-95"
                >
                  <Play className="w-5 h-5 inline-block mr-2" />
                  Начать сбор!
                </button>

                <p className="text-stone-500 text-xs mt-4">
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
              className="absolute inset-0 flex items-center justify-center bg-stone-900/70 backdrop-blur-sm rounded-2xl"
            >
              <div className="text-center animate-fadeIn">
                <Pause className="w-16 h-16 text-white/80 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-white mb-2">Пауза</h2>
                <p className="text-stone-400 text-sm mb-4">
                  Собрано: {potatoesCollected}/{MAX_POTATOES} 🥔
                </p>
                <button
                  onClick={togglePause}
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 to-yellow-600 text-white font-bold rounded-xl shadow-lg hover:scale-105 transition-all active:scale-95"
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
              className="absolute inset-0 flex items-center justify-center bg-stone-900/85 backdrop-blur-sm rounded-2xl"
            >
              <div className="text-center p-6 animate-slideUp">
                <div className="text-4xl mb-2">💀🥔</div>
                <h2 className="text-2xl font-bold text-white mb-1">
                  Упал и раздавил картошку!
                </h2>
                <p className="text-amber-300 text-lg mb-1">
                  Собрал: {potatoesCollected} 🥔
                </p>
                <p className="text-stone-400 text-sm mb-1">Очки: {score}</p>
                {isNewHighScore && (
                  <p className="text-yellow-400 text-sm font-bold mb-2">
                    🏆 Новый рекорд!
                  </p>
                )}
                <p className="text-stone-500 text-xs mb-4">
                  До мешка: {MAX_POTATOES - potatoesCollected} шт.
                </p>

                {/* Difficulty Selection */}
                <div className="flex gap-2 mb-4 justify-center">
                  {(["easy", "medium", "hard"] as Difficulty[]).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-all ${
                        difficulty === diff
                          ? `bg-gradient-to-r ${DIFFICULTY_COLORS[diff]} text-white shadow-lg`
                          : "bg-stone-700/50 text-stone-300 hover:bg-stone-600/50"
                      }`}
                    >
                      {DIFFICULTY_LABELS[diff]}
                    </button>
                  ))}
                </div>

                <button
                  onClick={restartGame}
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 to-yellow-600 text-white font-bold rounded-xl shadow-lg hover:scale-105 transition-all active:scale-95"
                >
                  <RotateCcw className="w-5 h-5 inline-block mr-2" />
                  Попробовать снова
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Win Overlay */}
        <AnimatePresence>
          {gameState === "win" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-stone-900/85 backdrop-blur-sm rounded-2xl"
            >
              <div className="text-center p-6 animate-slideUp">
                <div className="text-5xl mb-3">🏆🥔🎉</div>
                <h2 className="text-2xl font-bold text-yellow-300 mb-2">
                  Мешок полон!
                </h2>
                <p className="text-white text-lg mb-1">
                  Все {MAX_POTATOES} картофелин собраны!
                </p>
                <p className="text-amber-300 text-xl font-bold mb-1">
                  Очки: {score}
                </p>
                {isNewHighScore && (
                  <p className="text-yellow-400 text-sm font-bold mb-2">
                    🏆 Новый рекорд!
                  </p>
                )}

                <button
                  onClick={restartGame}
                  className="mt-4 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl shadow-lg hover:scale-105 transition-all active:scale-95"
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
        className="mt-3 flex flex-col items-center gap-2"
      >
        {/* Action Buttons */}
        <div className="flex gap-3 mb-2">
          {gameState === "playing" && (
            <button
              onClick={togglePause}
              className="p-3 bg-stone-700/80 rounded-xl text-white hover:bg-stone-600 transition-all active:scale-90 border border-amber-800/30"
              title="Пауза (Esc)"
            >
              <Pause className="w-5 h-5" />
            </button>
          )}
          {(gameState === "playing" || gameState === "paused") && (
            <button
              onClick={restartGame}
              className="p-3 bg-stone-700/80 rounded-xl text-white hover:bg-stone-600 transition-all active:scale-90 border border-amber-800/30"
              title="Перезапуск"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-3 rounded-xl text-white transition-all active:scale-90 border ${
              showSettings
                ? "bg-amber-600/80 border-amber-500/50"
                : "bg-stone-700/80 hover:bg-stone-600 border-amber-800/30"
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
            onTouchStart={(e) => {
              e.preventDefault();
              handleDirectionButton("UP");
            }}
            className="p-4 bg-stone-700/80 rounded-xl text-white active:bg-stone-500 transition-all active:scale-90 border border-amber-800/30 flex items-center justify-center"
          >
            <ChevronUp className="w-6 h-6" />
          </button>
          <div />
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              handleDirectionButton("LEFT");
            }}
            className="p-4 bg-stone-700/80 rounded-xl text-white active:bg-stone-500 transition-all active:scale-90 border border-amber-800/30 flex items-center justify-center"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              handleDirectionButton("DOWN");
            }}
            className="p-4 bg-stone-700/80 rounded-xl text-white active:bg-stone-500 transition-all active:scale-90 border border-amber-800/30 flex items-center justify-center"
          >
            <ChevronDown className="w-6 h-6" />
          </button>
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              handleDirectionButton("RIGHT");
            }}
            className="p-4 bg-stone-700/80 rounded-xl text-white active:bg-stone-500 transition-all active:scale-90 border border-amber-800/30 flex items-center justify-center"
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
            className="mt-4 bg-stone-800/90 backdrop-blur-sm rounded-xl p-4 border border-amber-800/30 max-w-xs w-full"
          >
            <h3 className="text-white font-bold mb-3 text-center">
              Настройки
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-stone-400 text-sm block mb-1">
                  Сложность
                </label>
                <div className="flex gap-2">
                  {(["easy", "medium", "hard"] as Difficulty[]).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`flex-1 px-3 py-2 rounded-lg font-medium text-sm transition-all ${
                        difficulty === diff
                          ? `bg-gradient-to-r ${DIFFICULTY_COLORS[diff]} text-white shadow-lg`
                          : "bg-stone-700/50 text-stone-300 hover:bg-stone-600/50"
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
                    setHighScoreStorage(0);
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
        className="text-stone-600 text-xs mt-3 text-center hidden md:block"
      >
        Управление: WASD / Стрелки | Пауза: Esc / P
      </motion.p>
    </div>
  );
}
