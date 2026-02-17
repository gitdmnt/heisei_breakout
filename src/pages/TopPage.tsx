import type { PacketV1 } from "../types/packet";
import { TopForm } from "../components/TopForm";

type TopPageProps = {
  packet: PacketV1;
  onGenerate: (next: PacketV1) => void;
};

export function TopPage({ packet, onGenerate }: TopPageProps) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:py-12">
      <header className="mb-6 text-center md:mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-100 md:text-4xl">
          Heisei Breakout
        </h1>
        <p className="mt-2 text-sm text-slate-400 md:text-base">
          Before/After画像の差分からブロック崩しを自動生成します
        </p>
      </header>

      <TopForm initialValue={packet} onGenerate={onGenerate} />
    </main>
  );
}
