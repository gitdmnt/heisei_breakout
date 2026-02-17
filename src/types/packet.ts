export type PacketV1 = {
  v: 1;
  t: string;
  a: string;
  b: string;
  g: number;
  s: number;
};

export const DEFAULT_PACKET: PacketV1 = {
  v: 1,
  t: "Untitled Diff Breakout",
  a: "",
  b: "",
  g: 20,
  s: 5,
};
