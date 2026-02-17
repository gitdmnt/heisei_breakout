export type DiffBlock = {
  x: number;
  y: number;
};

export type BoardMeta = {
  cellSize: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
};

export type ProcessedDiff = {
  meta: BoardMeta;
  blocks: DiffBlock[];
  aliveMask: Uint8Array;
  threshold: number;
};
