import { useState } from "react";
import type { PacketV1 } from "../types/packet";
import { cn } from "../utils/cn";

type TopFormProps = {
  initialValue: PacketV1;
  onGenerate: (next: PacketV1) => void;
};

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1 block text-sm font-medium text-slate-300">
      {children}
    </label>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 outline-none transition",
        "focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/30",
        props.className,
      )}
    />
  );
}

export function TopForm({ initialValue, onGenerate }: TopFormProps) {
  const [title, setTitle] = useState(initialValue.t);
  const [beforeUrl, setBeforeUrl] = useState(initialValue.a);
  const [afterUrl, setAfterUrl] = useState(initialValue.b);
  const [grid, setGrid] = useState(initialValue.g);
  const [speed, setSpeed] = useState(initialValue.s);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!beforeUrl.trim() || !afterUrl.trim()) {
      setError("Image A / Image B のURLを入力してください。");
      return;
    }

    setError("");
    onGenerate({
      v: 1,
      t: title.trim() || "Untitled Diff Breakout",
      a: beforeUrl.trim(),
      b: afterUrl.trim(),
      g: grid,
      s: speed,
    });
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-2xl border border-slate-700 bg-panel/90 p-5 shadow-soft"
    >
      <div>
        <Label>Title</Label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="平成の変化"
        />
      </div>

      <div>
        <Label>Image A URL（Before）</Label>
        <Input
          value={beforeUrl}
          onChange={(e) => setBeforeUrl(e.target.value)}
          placeholder="https://..."
          autoComplete="off"
        />
      </div>

      <div>
        <Label>Image B URL（After）</Label>
        <Input
          value={afterUrl}
          onChange={(e) => setAfterUrl(e.target.value)}
          placeholder="https://..."
          autoComplete="off"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-slate-300">
          <span>Grid Size</span>
          <strong className="text-cyan-200">{grid}px</strong>
        </div>
        <input
          type="range"
          min={4}
          max={80}
          step={1}
          value={grid}
          onChange={(e) => setGrid(Number(e.target.value))}
          className="w-full"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-slate-300">
          <span>Ball Speed</span>
          <strong className="text-cyan-200">{speed}</strong>
        </div>
        <input
          type="range"
          min={2}
          max={12}
          step={1}
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          className="w-full"
        />
      </div>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
        画像はCloudflare Pages
        Functions経由で安全に取得します。https画像のみ対応で、ローカルIPや一部制限付きURLはセキュリティ上ブロックされます。
      </div>

      {error && <p className="text-sm text-rose-300">{error}</p>}

      <button
        type="submit"
        className="w-full rounded-lg bg-cyan-300 px-4 py-2 font-semibold text-slate-950 transition hover:bg-cyan-200"
      >
        生成
      </button>
    </form>
  );
}
