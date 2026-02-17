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
  const revealCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const pointerXRef = useRef(meta.width / 2);
  const aliveMaskRef = useRef<Uint8Array>(new Uint8Array(initialAliveMask));
  const remainingRef = useRef(blocks.length);

  const [hud, setHud] = useState<HudState>({
    score: 0,
    lives: 3,
    remaining: blocks.length,
    status: "ready",
  });

  const boardSize = useMemo(
    () => ({ width: meta.width, height: meta.height }),
    [meta.height, meta.width],
  );

  useEffect(() => {
    const reveal = document.createElement("canvas");
    reveal.width = meta.width;
    reveal.height = meta.height;
    revealCanvasRef.current = reveal;

    aliveMaskRef.current = new Uint8Array(initialAliveMask);
    remainingRef.current = blocks.length;

    setHud({
      score: 0,
      lives: 3,
      remaining: blocks.length,
      status: "ready",
    });
  }, [blocks.length, initialAliveMask, meta.height, meta.width]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const reveal = revealCanvasRef.current;
    if (!canvas || !reveal) {
      return;
    }

    canvas.width = meta.width;
    canvas.height = meta.height;

    const ctx = canvas.getContext("2d");
    const revealCtx = reveal.getContext("2d");

    if (!ctx || !revealCtx) {
      return;
    }

    const cell = meta.cellSize;
    const speed = ballSpeed * 82;

    const paddle: PaddleState = {
      w: Math.max(80, meta.width * 0.14),
      h: 12,
      x: meta.width / 2 - Math.max(80, meta.width * 0.14) / 2,
      y: meta.height - 34,
    };

    const ball: BallState = {
      x: meta.width / 2,
      y: meta.height * 0.65,
      vx: speed,
      vy: -speed,
      r: 7,
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, meta.width, meta.height);
      ctx.drawImage(beforeImage, 0, 0, meta.width, meta.height);

      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, meta.width, meta.height);

      ctx.drawImage(reveal, 0, 0);

      ctx.fillStyle = "rgba(110, 231, 255, 0.85)";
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
        ctx.fillRect(x + 1, y + 1, Math.max(0, w - 2), Math.max(0, h - 2));
      }

      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);

      ctx.beginPath();
      ctx.fillStyle = "#fde68a";
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();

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
      ball.vx = speed * (Math.random() > 0.5 ? 1 : -1);
      ball.vy = -speed;
      paddle.x = meta.width / 2 - paddle.w / 2;
    };

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;

      if (status !== "playing") {
        drawFrame();
        return;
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
        ball.vx = speed * hitPos;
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

          revealCtx.drawImage(afterImage, rx, ry, rw, rh, rx, ry, rw, rh);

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

      drawFrame();
      animationRef.current = requestAnimationFrame(step);
    };

    drawFrame();
    animationRef.current = requestAnimationFrame(step);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [afterImage, ballSpeed, beforeImage, blocks, meta, title]);

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const scaleX = meta.width / rect.width;
    pointerXRef.current = (e.clientX - rect.left) * scaleX;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-200">
        <span>Score: {hud.score}</span>
        <span>Lives: {hud.lives}</span>
        <span>Blocks: {hud.remaining}</span>
        <span className="font-semibold text-cyan-200">
          {hud.status.toUpperCase()}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-700 bg-black shadow-soft">
        <canvas
          ref={canvasRef}
          onPointerMove={onPointerMove}
          onPointerDown={onPointerMove}
          className="h-auto w-full touch-none"
          style={{ aspectRatio: `${boardSize.width} / ${boardSize.height}` }}
        />
      </div>
    </div>
  );
}
