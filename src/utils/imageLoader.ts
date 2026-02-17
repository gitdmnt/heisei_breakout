async function readBackendError(response: Response): Promise<string> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.toLowerCase().includes("application/json")) {
    try {
      const data = (await response.json()) as { error?: unknown };
      if (typeof data.error === "string" && data.error.trim()) {
        return data.error;
      }
    } catch {
      // noop
    }
  }

  try {
    const text = await response.text();
    if (text.trim()) {
      return text;
    }
  } catch {
    // noop
  }

  return `画像取得に失敗しました (status: ${response.status})`;
}

function loadImageFromObjectUrl(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("画像のデコードに失敗しました。"));
    img.src = objectUrl;
  });
}

export async function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  const raw = url.trim();
  if (!raw) {
    throw new Error("画像URLが空です。");
  }

  const proxyUrl = `/api/image?u=${encodeURIComponent(raw)}`;
  if (proxyUrl.length > 4096) {
    throw new Error("URLが長すぎます。");
  }

  const response = await fetch(proxyUrl, { method: "GET" });

  if (!response.ok) {
    // バックエンドのエラー文言をそのまま表示する
    throw new Error(await readBackendError(response));
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await loadImageFromObjectUrl(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
