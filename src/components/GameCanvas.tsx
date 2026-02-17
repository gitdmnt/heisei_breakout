import { useEffect, useMemo, useRef, useState } from "react";
import type { BoardMeta, DiffBlock } from "../types/game";

type GameCanvasProps = {
  title: string;
  beforeImage: HTMLImageElement;
  afterImage: HTMLImageElement;
  meta: BoardMeta;
  blocks: DiffBlock[];
  initialAliveMask: Uint8Array;
  ballSpeed: number;
};

type BallState = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
};

type PaddleState = {
  x: number;
  y: number;
  w: number;
  h: number;
};

type Status = "ready" | "playing" | "win" | "lose";

type HudState = {
  score: number;
  lives: number;
  remaining: number;
  status: Status;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function circleRectHit(
  ball: BallState,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
) {
  const nx = clamp(ball.x, rx, rx + rw);
  const ny = clamp(ball.y, ry, ry + rh);
  const dx = ball.x - nx;
  const dy = ball.y - ny;
  return dx * dx + dy * dy <= ball.r * ball.r;
}

export function GameCanvas({
  title,
  beforeImage,
  afterImage,
  meta,
  blocks,
  initialAliveMask,
  ballSpeed,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const pointerXRef = useRef(meta.width / 2);
  const aliveMaskRef = useRef<Uint8Array>(new Uint8Array(initialAliveMask));
  const remainingRef = useRef(blocks.length);
  const speedRef = useRef(ballSpeed * 82);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [resetCount, setResetCount] = useState(0);

  const [hud, setHud] = useState<HudState>({
    score: 0,
    lives: 3,
    remaining: blocks.length,
    status: "ready",
  });

  const boardSize = useMemo(
    () => ({ width: meta.width * 0.7, height: meta.height * 0.7 }),
    [meta.height, meta.width],
  );

  useEffect(() => {
    speedRef.current = ballSpeed * 82 * speedMultiplier;
  }, [ballSpeed, speedMultiplier]);

  // ゲーム初期化
  useEffect(() => {
    aliveMaskRef.current = new Uint8Array(initialAliveMask);
    remainingRef.current = blocks.length;

    setHud({
      score: 0,
      lives: 3,
      remaining: blocks.length,
      status: "ready",
    });
  }, [blocks.length, initialAliveMask, meta.height, meta.width, resetCount]);

  // ゲームループ
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    canvas.width = meta.width;
    canvas.height = meta.height;

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      return;
    }

    const cell = meta.cellSize;
    const speed = () => speedRef.current;

    const paddle: PaddleState = {
      w: Math.max(80, meta.width * 0.14),
      h: 12,
      x: meta.width / 2 - Math.max(80, meta.width * 0.14) / 2,
      y: meta.height - 34,
    };

    const ball: BallState = {
      x: meta.width / 2,
      y: meta.height * 0.65,
      vx: speed(),
      vy: -speed(),
      r: 7,
    };

    const drawFrame = (now: number) => {
      ctx.clearRect(0, 0, meta.width, meta.height);
      ctx.drawImage(afterImage, 0, 0, meta.width, meta.height);

      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        const idx = b.y * meta.cols + b.x;
        if (aliveMaskRef.current[idx] === 0) {
          continue;
        }

        const x = b.x * cell;
        const y = b.y * cell;
        const w = Math.min(cell, meta.width - x);
        const h = Math.min(cell, meta.height - y);
        ctx.drawImage(beforeImage, x, y, w, h, x, y, w, h);
      }

      if (status === "playing") {
        const pulse = (now % 2400) / 2400;
        const glow = pulse < 0.35 ? (0.35 - pulse) / 0.35 : 0;

        if (glow > 0) {
          ctx.save();
          ctx.globalAlpha = 0.35 * glow;
          ctx.globalCompositeOperation = "screen";
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = "#ffffff";
          ctx.shadowBlur = 18 * glow;

          for (let i = 0; i < blocks.length; i++) {
            const b = blocks[i];
            const idx = b.y * meta.cols + b.x;
            if (aliveMaskRef.current[idx] === 0) {
              continue;
            }
            const x = b.x * cell;
            const y = b.y * cell;
            const w = Math.min(cell, meta.width - x);
            const h = Math.min(cell, meta.height - y);
            ctx.fillRect(x, y, w, h);
          }

          ctx.restore();
        }
      }

      ctx.save();
      ctx.fillStyle = "#0b0b0b";
      ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.strokeRect(paddle.x, paddle.y, paddle.w, paddle.h);
      ctx.strokeStyle = "#0b0b0b";
      ctx.lineWidth = 2;
      ctx.strokeRect(paddle.x, paddle.y, paddle.w, paddle.h);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.fillStyle = "#ffffff";
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0b0b0b";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = "bold 14px ui-sans-serif, system-ui";
      ctx.fillText(title, 10, 22);
    };

    const setGameStatus = (status: Status, lives: number, score: number) => {
      setHud({
        status,
        lives,
        score,
        remaining: remainingRef.current,
      });
    };

    let score = 0;
    let lives = 3;
    let status: Status = "playing";
    let lastTime = performance.now();

    setGameStatus("playing", lives, score);

    const resetBall = () => {
      ball.x = meta.width / 2;
      ball.y = meta.height * 0.65;
      ball.vx = speed() * (Math.random() > 0.5 ? 1 : -1);
      ball.vy = -speed();
      paddle.x = meta.width / 2 - paddle.w / 2;
    };

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;

      if (status !== "playing") {
        drawFrame(now);
        return;
      }

      const desiredSpeed = speed();
      const currentSpeed = Math.hypot(ball.vx, ball.vy);
      if (currentSpeed > 0 && desiredSpeed > 0) {
        const scale = desiredSpeed / currentSpeed;
        ball.vx *= scale;
        ball.vy *= scale;
      }

      paddle.x = clamp(
        pointerXRef.current - paddle.w / 2,
        0,
        meta.width - paddle.w,
      );

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x - ball.r <= 0) {
        ball.x = ball.r;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x + ball.r >= meta.width) {
        ball.x = meta.width - ball.r;
        ball.vx = -Math.abs(ball.vx);
      }

      if (ball.y - ball.r <= 0) {
        ball.y = ball.r;
        ball.vy = Math.abs(ball.vy);
      }

      if (ball.y - ball.r > meta.height) {
        lives--;
        if (lives <= 0) {
          status = "lose";
        } else {
          resetBall();
        }
        setGameStatus(status, lives, score);
      }

      if (
        ball.vy > 0 &&
        circleRectHit(ball, paddle.x, paddle.y, paddle.w, paddle.h)
      ) {
        const hitPos = ((ball.x - paddle.x) / paddle.w - 0.5) * 2;
        ball.vx = speed() * hitPos;
        ball.vy = -Math.abs(ball.vy);
        ball.y = paddle.y - ball.r - 0.2;
      }

      const minCol = clamp(
        Math.floor((ball.x - ball.r) / cell),
        0,
        meta.cols - 1,
      );
      const maxCol = clamp(
        Math.floor((ball.x + ball.r) / cell),
        0,
        meta.cols - 1,
      );
      const minRow = clamp(
        Math.floor((ball.y - ball.r) / cell),
        0,
        meta.rows - 1,
      );
      const maxRow = clamp(
        Math.floor((ball.y + ball.r) / cell),
        0,
        meta.rows - 1,
      );

      let hitBlock = false;

      for (let gy = minRow; gy <= maxRow; gy++) {
        for (let gx = minCol; gx <= maxCol; gx++) {
          const idx = gy * meta.cols + gx;
          if (aliveMaskRef.current[idx] === 0) {
            continue;
          }

          const rx = gx * cell;
          const ry = gy * cell;
          const rw = Math.min(cell, meta.width - rx);
          const rh = Math.min(cell, meta.height - ry);

          if (!circleRectHit(ball, rx, ry, rw, rh)) {
            continue;
          }

          aliveMaskRef.current[idx] = 0;
          remainingRef.current -= 1;
          score += 100;

          const overlapX = Math.min(
            Math.abs(ball.x - rx),
            Math.abs(ball.x - (rx + rw)),
          );
          const overlapY = Math.min(
            Math.abs(ball.y - ry),
            Math.abs(ball.y - (ry + rh)),
          );

          if (overlapX < overlapY) {
            ball.vx *= -1;
          } else {
            ball.vy *= -1;
          }

          setGameStatus(status, lives, score);
          hitBlock = true;

          if (remainingRef.current <= 0) {
            status = "win";
            setGameStatus(status, lives, score);
          }

          break;
        }
        if (hitBlock) {
          break;
        }
      }

      drawFrame(now);
      animationRef.current = requestAnimationFrame(step);
    };

    drawFrame(performance.now());
    animationRef.current = requestAnimationFrame(step);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [afterImage, beforeImage, blocks, meta, title, resetCount]);

  const handleReset = () => {
    setResetCount((prev) => prev + 1);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const scaleX = meta.width / rect.width;
    pointerXRef.current = (e.clientX - rect.left) * scaleX;
  };

  const proceeding = useMemo(() => {
    if (blocks.length === 0) {
      return 0;
    }
    const cleared = blocks.length - hud.remaining;
    return Math.max(
      0,
      Math.min(100, Math.round((cleared / blocks.length) * 100)),
    );
  }, [blocks.length, hud.remaining]);

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <div className="flex flex-col flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-900/40 px-3 py-3 text-sm text-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-3">
          <label className="flex items-center gap-2">
            <span className="whitespace-nowrap text-slate-300">Speed</span>
            <input
              type="range"
              min={0.6}
              max={2.0}
              step={0.05}
              value={speedMultiplier}
              onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
              className="w-40 accent-cyan-300"
            />
            <span className="w-12 text-right text-slate-100">
              {speedMultiplier.toFixed(2)}x
            </span>
          </label>
          <button
            onClick={handleReset}
            className="rounded-lg border border-cyan-300/40 bg-cyan-300/10 px-3 py-2 font-medium text-cyan-100 hover:bg-cyan-300/20"
          >
            Restart
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-200">
          <span>Proceeding: {proceeding}%</span>
          <span>Balls: {hud.lives}</span>
          <span>Remaining Blocks: {hud.remaining}</span>
          <span className="font-semibold text-cyan-200">
            {hud.status.toUpperCase()}
          </span>
        </div>
      </div>
      <div
        className="mx-auto inline-block overflow-hidden rounded-2xl border border-slate-700 bg-black shadow-soft"
        style={{
          width: `${boardSize.width}px`,
          height: `${boardSize.height}px`,
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerMove={onPointerMove}
          onPointerDown={onPointerMove}
          className="h-full w-full touch-none"
        />
      </div>
    </div>
  );
}
