import { useEffect, useRef, useState } from "react";
import { GameCanvas, type HudState } from "../components/GameCanvas";
import type { PacketV1 } from "../types/packet";
import type { ProcessedDiff } from "../types/game";
import { loadImageFromUrl } from "../utils/imageLoader";
import { processImageDiff } from "../utils/imageProcessor";

type GamePageProps = {
  packet: PacketV1;
  onEdit: () => void;
};

type LoadedAssets = {
  before: HTMLImageElement;
  after: HTMLImageElement;
  diff: ProcessedDiff;
};

export function GamePage({ packet, onEdit }: GamePageProps) {
  const [assets, setAssets] = useState<LoadedAssets | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [resetKey, setResetKey] = useState(0);
  const [hud, setHud] = useState<HudState | null>(null);
  const [proceeding, setProceeding] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const gameAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let canceled = false;

    const run = async () => {
      setIsLoading(true);
      setError("");
      setAssets(null);
      setHud(null);
      setProceeding(0);

      try {
        const [before, after] = await Promise.all([
          loadImageFromUrl(packet.a),
          loadImageFromUrl(packet.b),
        ]);

        const diff = processImageDiff(before, after, packet.g);
        if (diff.blocks.length === 0) {
          throw new Error(
            "差分が検出されませんでした。別の画像またはGrid Sizeを試してください。",
          );
        }

        if (!canceled) {
          setAssets({ before, after, diff });
        }
      } catch (e) {
        if (!canceled) {
          setError(
            e instanceof Error ? e.message : "不明なエラーが発生しました。",
          );
        }
      } finally {
        if (!canceled) {
          setIsLoading(false);
        }
      }
    };

    void run();

    return () => {
      canceled = true;
    };
  }, [packet.a, packet.b, packet.g]);

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, []);

  const onShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      window.alert("共有URLをコピーしました。");
    } catch {
      window.alert("URLコピーに失敗しました。");
    }
  };

  const onReset = () => {
    setResetKey((prev) => prev + 1);
  };

  const onToggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await gameAreaRef.current?.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-6 md:gap-8 md:py-10">
      <div className="flex flex-col gap-6 lg:flex-row">
        <section
          ref={gameAreaRef}
          className="flex flex-1 items-center justify-center rounded-3xl border border-slate-200 bg-white/90 p-4 shadow-card"
        >
          {isLoading && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-soft">
              画像を解析中...
            </div>
          )}

          {error && !isLoading && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-600 shadow-soft">
              {error}
            </div>
          )}

          {!isLoading && !error && assets && (
            <GameCanvas
              title={packet.t}
              beforeImage={assets.before}
              afterImage={assets.after}
              meta={assets.diff.meta}
              blocks={assets.diff.blocks}
              initialAliveMask={assets.diff.aliveMask}
              ballSpeed={packet.s}
              speedMultiplier={speedMultiplier}
              resetKey={resetKey}
              onHudChange={setHud}
              onProceedingChange={setProceeding}
            />
          )}
        </section>

        <aside className="flex w-full flex-col gap-5 rounded-3xl border border-slate-200 bg-white/90 p-5 shadow-soft lg:w-[320px] xl:w-90">
          <div className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold text-slate-900 md:text-2xl">
              {packet.t}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 md:text-sm">
              <span>Grid: {packet.g}px</span>
              <span className="h-3 w-px bg-slate-200" />
              <span>Speed: {packet.s}</span>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={onShare}
                className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-pink-500 border border-pink-200 hover:text-white transition hover:bg-pink-500 hover:border-pink-500"
              >
                Share
              </button>
              <button
                onClick={onToggleFullscreen}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              </button>
              <button
                onClick={onEdit}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Edit
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>Speed Multiplier</span>
              <strong className="text-pink-500">
                {speedMultiplier.toFixed(2)}x
              </strong>
            </div>
            <input
              type="range"
              min={0.6}
              max={2.0}
              step={0.05}
              value={speedMultiplier}
              onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
              className="w-full accent-pink-500"
            />
            <button
              onClick={onReset}
              className="mt-1 rounded-xl border border-pink-200 bg-pink-50 px-4 py-2 text-sm font-semibold text-pink-600 transition hover:bg-pink-100"
            >
              Restart
            </button>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-600">
            <div className="flex items-center justify-between">
              <span>Proceeding</span>
              <span className="font-semibold text-pink-500">{proceeding}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Balls</span>
              <span className="font-semibold text-slate-800">
                {hud?.lives ?? "-"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Remaining Blocks</span>
              <span className="font-semibold text-slate-800">
                {hud?.remaining ?? "-"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Status</span>
              <span className="font-semibold text-pink-500">
                {hud?.status ? hud.status.toUpperCase() : "-"}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
