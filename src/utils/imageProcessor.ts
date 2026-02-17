import type { DiffBlock, ProcessedDiff } from "../types/game";

function clampGridSize(gridSize: number): number {
  return Math.max(4, Math.min(80, Math.round(gridSize)));
}

function normalizeSize(a: HTMLImageElement, b: HTMLImageElement) {
  const width = Math.min(a.naturalWidth, b.naturalWidth);
  const height = Math.min(a.naturalHeight, b.naturalHeight);

  if (width <= 0 || height <= 0) {
    throw new Error("画像サイズが不正です。");
  }

  return { width, height };
}

function createWorkingCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) {
    throw new Error("Canvas 2Dコンテキストの取得に失敗しました。");
  }

  return { canvas, ctx };
}

export function processImageDiff(
  beforeImg: HTMLImageElement,
  afterImg: HTMLImageElement,
  gridSize: number,
): ProcessedDiff {
  const { width, height } = normalizeSize(beforeImg, afterImg);
  const cellSize = clampGridSize(gridSize);
  const cols = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);

  const aCanvas = createWorkingCanvas(width, height);
  const bCanvas = createWorkingCanvas(width, height);

  aCanvas.ctx.drawImage(beforeImg, 0, 0, width, height);
  bCanvas.ctx.drawImage(afterImg, 0, 0, width, height);

  let pixelsA: Uint8ClampedArray;
  let pixelsB: Uint8ClampedArray;

  try {
    pixelsA = aCanvas.ctx.getImageData(0, 0, width, height).data;
    pixelsB = bCanvas.ctx.getImageData(0, 0, width, height).data;
  } catch {
    throw new Error(
      "画像ピクセルの取得に失敗しました。CORS制約の可能性があります。CORS許可済み画像を使用してください。",
    );
  }

  const aliveMask = new Uint8Array(cols * rows);
  const blocks: DiffBlock[] = [];

  // RGB差分平均。閾値は経験値で調整。
  const threshold = 28;

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const sx = gx * cellSize;
      const sy = gy * cellSize;
      const ex = Math.min(sx + cellSize, width);
      const ey = Math.min(sy + cellSize, height);

      let totalDiff = 0;
      let count = 0;

      for (let y = sy; y < ey; y++) {
        const rowOffset = y * width;
        for (let x = sx; x < ex; x++) {
          const i = (rowOffset + x) * 4;
          const dr = Math.abs(pixelsA[i] - pixelsB[i]);
          const dg = Math.abs(pixelsA[i + 1] - pixelsB[i + 1]);
          const db = Math.abs(pixelsA[i + 2] - pixelsB[i + 2]);

          totalDiff += dr + dg + db;
          count++;
        }
      }

      const avgDiff = count > 0 ? totalDiff / count / 3 : 0;
      if (avgDiff >= threshold) {
        const idx = gy * cols + gx;
        aliveMask[idx] = 1;
        blocks.push({ x: gx, y: gy });
      }
    }
  }

  return {
    meta: {
      cellSize,
      cols,
      rows,
      width,
      height,
    },
    blocks,
    aliveMask,
    threshold,
  };
}
