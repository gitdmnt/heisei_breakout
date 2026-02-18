import type { PacketV1 } from "../types/packet";
import { TopForm } from "../components/TopForm";

type TopPageProps = {
  packet: PacketV1;
  onGenerate: (next: PacketV1) => void;
};

export function TopPage({ packet, onGenerate }: TopPageProps) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-5 py-10 md:gap-12 md:py-14">
      <header className="flex flex-col items-center gap-3 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl">
          Heisei Breakout
        </h1>
        <p className="max-w-2xl text-sm text-slate-500 md:text-base">
          脱衣ブロック崩しを自動生成します。
        </p>
      </header>

      <TopForm initialValue={packet} onGenerate={onGenerate} />
    </main>
  );
}
