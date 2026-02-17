import { useState } from "react";
import { useUrlState } from "./hooks/useUrlState";
import type { PacketV1 } from "./types/packet";
import { TopPage } from "./pages/TopPage";
import { GamePage } from "./pages/GamePage";

type ViewMode = "top" | "game";

function App() {
  const { packet, setPacket, hasHashPacket } = useUrlState();
  const [mode, setMode] = useState<ViewMode>(hasHashPacket ? "game" : "top");

  const handleGenerate = (next: PacketV1) => {
    setPacket(next, true);
    setMode("game");
  };

  const handleEdit = () => {
    setMode("top");
  };

  return (
    <div className="min-h-screen h-screen bg-bg text-slate-100">
      {mode === "top" ? (
        <TopPage packet={packet} onGenerate={handleGenerate} />
      ) : (
        <GamePage packet={packet} onEdit={handleEdit} />
      )}
    </div>
  );
}

export default App;
