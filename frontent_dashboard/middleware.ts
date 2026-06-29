// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SECRET_KEY = process.env.SECRET_KEY;
if (!SECRET_KEY) {
  throw new Error("❌ SECRET_KEY غير معرف في .env.local");
}
const SECRET = new TextEncoder().encode(SECRET_KEY);

export async function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const token = req.cookies.get("access_token")?.value;

  // 🟢 اطبع كل الكوكيز
  console.log("🍪 All Cookies:", req.cookies.getAll());
  console.log("🔍 Token from cookies:", token ? "✅ موجود" : "❌ مفقود");

  if (!token) {
    console.log("⚠️ لا يوجد access_token → إعادة توجيه لـ /login");
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  try {
    const { payload } = await jwtVerify(token, SECRET);
    console.log("✅ JWT صالح. payload:", payload);

    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-user-id", payload.sub as string);

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  } catch (err) {
    console.error("❌ JWT error:", err);
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*", "/profile", "/profile/:path*"],
};
