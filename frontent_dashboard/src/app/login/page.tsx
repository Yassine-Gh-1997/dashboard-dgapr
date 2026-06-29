"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/context/I18nContext";
import LanguageSelector from "@/components/LanguageSelector";
import Link from "next/link";
import { FloatingOrb } from "@/components/ui/floatingOrb";
import { SubmitButton } from "@/components/ui/button";
import { ErrorAlert } from "@/components/ui/dialog";
import { FormInput, PasswordInput } from "@/components/ui/input";
import { LogoBanner, PageHeading } from "@/components/ui/headings";

const THEME = {
  pageBg: "bg-gradient-to-br from-black via-green-800 to-black", 
  cardBg: "bg-white/10 backdrop-blur-xl border border-white/20 pb-14",
} as const;

export default function LoginPage() {
  const { translate, locale } = useI18n();
  const { login, user } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Arabic locale → RTL layout direction
  const dir: "ltr" | "rtl" = locale === "ar" ? "rtl" : "ltr";

  // 🌟 التوجيه الديناميكي بناءً على صلاحيات ومسار المستخدم المخصص
  useEffect(() => {
    if (loggingIn && user) {
      if (user.must_change_password) {
        router.push("/profile");
      } else {
        // إذا كان هناك مسار مخصص نتوجه إليه، وإلا نذهب للوحة التحكم العامة
        const targetPath = user.dashboard_path || "/dashboard";
        router.push(targetPath);
      }
    }
  }, [user, loggingIn, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoggingIn(true);
    try {
      await login(email, password);
    } catch {
      setError(translate("loginPage.error_login"));
      setLoggingIn(false);
    }
  };

  return (
    <div
      dir={dir}
      className={`relative min-h-screen flex items-center justify-center overflow-hidden ${THEME.pageBg}`}
    >
      {/* Decorative ambient orbs */}
      <FloatingOrb
        style={{
          width: 500,
          height: 500,
          background: "#16a34a",
          top: -150,
          right: -150,
        }}
      />
      <FloatingOrb
        style={{
          width: 350,
          height: 350,
          background: "#15803d",
          bottom: -100,
          left: -100,
        }}
      />
      <FloatingOrb
        style={{
          width: 180,
          height: 180,
          background: "#166534",
          top: "40%",
          left: "30%",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      {/* Language selector – absolutely positioned top-right */}
      <div className="absolute top-4 right-4 z-50">
        <LanguageSelector />
      </div>

      {/* Glass card */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
        className={`
          relative z-10
          w-full max-w-md mx-4
          p-8 rounded-2xl shadow-2xl
          ${THEME.cardBg}
        `}
      >
        <LogoBanner logoSrc="/images/logo_dgapr.png" />
        <PageHeading />
        <ErrorAlert message={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput
            type="email"
            placeholder={translate("loginPage.email")}
            value={email}
            onChange={setEmail}
            dir={dir}
            required
          />
          <PasswordInput
            placeholder={translate("loginPage.password")}
            value={password}
            onChange={setPassword}
            dir={dir}
          />
          <SubmitButton
            label={translate("loginPage.login_button")}
            loading={loggingIn}
          />
        </form>
      </motion.div>
    </div>
  );
}