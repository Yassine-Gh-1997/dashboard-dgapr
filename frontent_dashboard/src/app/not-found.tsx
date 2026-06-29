"use client";

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-4">
      <h2 className="text-3xl font-bold text-green-400 mb-2">404 - الصفحة غير موجودة</h2>
      <p className="text-white/60 mb-6">عذراً، الرابط الذي تحاول الوصول إليه غير صحيح.</p>
      <Link 
        href="/dashboard" 
        className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-xl font-semibold transition-all"
      >
        العودة للوحة التحكم
      </Link>
    </div>
  );
}