// src/hook/protected.ts
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // قراءة التوكن من Cookie
  const token = req.cookies.access_token;

  if (!token) {
    return res.status(401).json({ detail: "Not authenticated" });
  }

  try {
    // التحقق من التوكن من خلال API الباك اند
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/auth/current-user`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw new Error("Invalid token");
    }

    const user = await response.json();
    res.status(200).json(user); // إرجاع بيانات المستخدم إذا التوكن صالح
  } catch (err) {
    res.status(401).json({ detail: "Invalid token" });
  }
}
