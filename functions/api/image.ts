type Env = {
  IMAGE_PROXY_ALLOW_HOSTS?: string;
  IMAGE_PROXY_MAX_BYTES?: string;
};

type EventContext = {
  request: Request;
  env: Env;
};

export const onRequestGet = async (
  context: EventContext,
): Promise<Response> => {
  const url = new URL(context.request.url);
  const targetUrl = url.searchParams.get("u") ?? url.searchParams.get("url");

  if (!targetUrl) {
    return new Response("Missing URL parameter", { status: 400 });
  }

  // ターゲットのオリジンを取得（Referer偽装用）
  let targetOrigin = "";
  try {
    targetOrigin = new URL(targetUrl).origin;
  } catch (e) {
    return new Response("Invalid URL", { status: 400 });
  }

  // 画像を取得（サーバー間通信）
  const imageResponse = await fetch(targetUrl, {
    headers: {
      // 一般的なChromeのUA (Mac/Windowsどちらでも可)
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      // 重要: 相手のサイトから来たように見せかける
      Referer: targetOrigin,
    },
    // リダイレクトを追跡する
    redirect: "follow",
  });

  // もし取得先自体がエラー（403/404/500等）を返してきた場合
  // そのまま返すとアプリ側でハンドリングしにくい場合はここで処理を分岐しても良い
  // 今回はそのままステータスを流すが、ヘッダーは作り直す

  // レスポンスヘッダーを新しく作成（相手のセキュリティヘッダーを除去するため）
  const newHeaders = new Headers();

  // Content-Type だけは維持する（画像の種類を知るため）
  const contentType = imageResponse.headers.get("Content-Type");
  if (contentType) {
    newHeaders.set("Content-Type", contentType);
  }

  // CORSヘッダーを「全許可」に設定
  newHeaders.set("Access-Control-Allow-Origin", "*");
  newHeaders.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  newHeaders.set("Access-Control-Allow-Headers", "*");
  // キャッシュ制御（任意：ブラウザにキャッシュさせる）
  newHeaders.set("Cache-Control", "public, max-age=86400");

  return new Response(imageResponse.body, {
    status: imageResponse.status,
    statusText: imageResponse.statusText,
    headers: newHeaders,
  });
};
