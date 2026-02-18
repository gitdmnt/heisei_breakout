import { useState } from "react";
import type { PacketV1 } from "../types/packet";
import { cn } from "../utils/cn";

type TopFormProps = {
  initialValue: PacketV1;
  onGenerate: (next: PacketV1) => void;
};

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1 block text-sm font-medium text-slate-600">
      {children}
    </label>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition",
        "focus:border-pink-400 focus:ring-4 focus:ring-pink-200",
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
      className="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-panel/90 p-6 shadow-card"
    >
      <div className="flex flex-col gap-2">
        <Label>Title</Label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Input a title for your breakout"
        />
      </div>

      <div className="flex flex-col gap-4 md:flex-row">
        <div className="flex flex-1 flex-col gap-2">
          <Label>Image A URL（Before）</Label>
          <Input
            value={beforeUrl}
            onChange={(e) => setBeforeUrl(e.target.value)}
            placeholder="https://i.pximg.net/..."
            autoComplete="off"
          />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <Label>Image B URL（After）</Label>
          <Input
            value={afterUrl}
            onChange={(e) => setAfterUrl(e.target.value)}
            placeholder="https://pbs.twimg.com/..."
            autoComplete="off"
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 md:flex-row">
        <div className="flex flex-1 flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Grid Size</span>
            <strong className="text-pink-500">{grid}px</strong>
          </div>
          <input
            type="range"
            min={4}
            max={80}
            step={1}
            value={grid}
            onChange={(e) => setGrid(Number(e.target.value))}
            className="w-full accent-pink-500"
          />
        </div>

        <div className="flex flex-1 flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Ball Speed</span>
            <strong className="text-pink-500">{speed}</strong>
          </div>
          <input
            type="range"
            min={2}
            max={12}
            step={1}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-full accent-pink-500"
          />
        </div>
      </div>

      {error && <p className="text-sm text-rose-500">{error}</p>}

      <button
        type="submit"
        className="w-full rounded-xl bg-accent px-5 py-2.5 font-semibold text-pink-500 border border-pink-200 hover:text-white transition hover:bg-pink-500 hover:border-pink-500 md:w-auto"
      >
        生成
      </button>
    </form>
  );
}
