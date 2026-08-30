import { NextResponse, type NextRequest } from "next/server";

/**
 * 相談役コンソールは学生に見せない裏側の画面なので、CONSOLE_PASSWORD が
 * 設定されていれば全ページ・全 API を HTTP Basic 認証で塞ぐ。
 * 未設定ならローカル開発として素通しする。
 */
export default function proxy(request: NextRequest) {
  const password = process.env.CONSOLE_PASSWORD?.trim();
  if (!password) return NextResponse.next();

  const header = request.headers.get("authorization");
  if (header?.startsWith("Basic ")) {
    const decoded = safeDecode(header.slice("Basic ".length));
    const supplied = decoded.slice(decoded.indexOf(":") + 1);
    if (decoded.includes(":") && timingSafeEqual(supplied, password)) {
      return NextResponse.next();
    }
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="hitokoto-intern console"' },
  });
}

function safeDecode(base64: string): string {
  try {
    return atob(base64);
  } catch {
    return "";
  }
}

/** 長さで早期 return せず、比較時間から答えが漏れないようにする。 */
function timingSafeEqual(a: string, b: string): boolean {
  const length = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < length; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
