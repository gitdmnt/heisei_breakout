import { useMemo, useState } from "react";
import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";
import { DEFAULT_PACKET, type PacketV1 } from "../types/packet";

function toSafeNumber(value: unknown, fallback: number) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return fallback;
  }
  return value;
}

function sanitizePacket(value: unknown): PacketV1 | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const raw = value as Partial<PacketV1>;
  if (raw.v !== 1) {
    return null;
  }

  if (typeof raw.a !== "string" || typeof raw.b !== "string") {
    return null;
  }

  const t = typeof raw.t === "string" ? raw.t : DEFAULT_PACKET.t;
  const g = Math.max(
    4,
    Math.min(80, Math.round(toSafeNumber(raw.g, DEFAULT_PACKET.g))),
  );
  const s = Math.max(
    2,
    Math.min(12, Math.round(toSafeNumber(raw.s, DEFAULT_PACKET.s))),
  );

  return {
    v: 1,
    t,
    a: raw.a,
    b: raw.b,
    g,
    s,
  };
}

export function encodePacket(packet: PacketV1): string {
  return compressToEncodedURIComponent(JSON.stringify(packet));
}

export function decodePacketFromHash(hash: string): PacketV1 | null {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) {
    return null;
  }

  try {
    const decompressed = decompressFromEncodedURIComponent(raw);
    if (!decompressed) {
      return null;
    }

    const parsed = JSON.parse(decompressed) as unknown;
    return sanitizePacket(parsed);
  } catch {
    return null;
  }
}

export function setHashFromPacket(packet: PacketV1) {
  const encoded = encodePacket(packet);
  window.location.hash = encoded;
}

export function readPacketFromHash(): PacketV1 | null {
  return decodePacketFromHash(window.location.hash);
}

export function useUrlState() {
  const initialFromHash = useMemo(() => readPacketFromHash(), []);
  const [packet, setPacketState] = useState<PacketV1>(
    initialFromHash ?? DEFAULT_PACKET,
  );

  const setPacket = (next: PacketV1, syncHash = true) => {
    setPacketState(next);
    if (syncHash) {
      setHashFromPacket(next);
    }
  };

  return {
    packet,
    setPacket,
    hasHashPacket: Boolean(initialFromHash),
  };
}
