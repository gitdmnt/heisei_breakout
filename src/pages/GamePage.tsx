import { useEffect, useState } from "react";
import { GameCanvas } from "../components/GameCanvas";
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

  useEffect(() => {
    let canceled = false;

    const run = async () => {
      setIsLoading(true);
      setError("");
      setAssets(null);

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

  const onShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      window.alert("共有URLをコピーしました。");
    } catch {
      window.alert("URLコピーに失敗しました。");
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl h-full max-h-screen px-3 py-4 md:px-6 md:py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 md:text-2xl">
            {packet.t}
          </h2>
          <p className="text-xs text-slate-400 md:text-sm">
            Grid: {packet.g}px / Speed: {packet.s}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onShare}
            className="rounded-lg border border-cyan-300/40 bg-cyan-300/10 px-3 py-2 text-sm font-medium text-cyan-100 hover:bg-cyan-300/20"
          >
            Share
          </button>
          <button
            onClick={onEdit}
            className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-100 hover:bg-slate-700"
          >
            Edit
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="rounded-xl border border-slate-700 bg-panel p-4 text-sm text-slate-200">
          画像を解析中...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {!isLoading && assets && (
        <GameCanvas
          title={packet.t}
          beforeImage={assets.before}
          afterImage={assets.after}
          meta={assets.diff.meta}
          blocks={assets.diff.blocks}
          initialAliveMask={assets.diff.aliveMask}
          ballSpeed={packet.s}
        />
      )}
    </main>
  );
}
