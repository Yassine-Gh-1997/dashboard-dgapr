"use client";

import {
  createContext,
  ReactNode,
  useContext,
  useState,
  useEffect,
  useMemo,
} from "react";
import { useAuth } from "@/context/AuthContext"; // 1️⃣ استيراد سياق المصادقة
interface I18nContextProps {
  t: Record<string, any>;
  locale: string;
  setLocale: (locale: string) => void;
  translate: (key: string) => string;
  getBackendMessage: (
    key: string,
    type?: "error" | "success",
  ) => React.ReactNode;
}

const I18nContext = createContext<I18nContextProps | undefined>(undefined);

export const useI18n = () => {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used within I18nProvider");
  return context;
};

interface I18nProviderProps {
  children: ReactNode;
}

export const I18nProvider = ({ children }: I18nProviderProps) => {
  const [locale, setLocale] = useState("en");
  const [t, setT] = useState<Record<string, any>>({});
  const { user } = useAuth(); // 2️⃣ جلب بيانات المستخدم الحالي
  useEffect(() => {
    if (user?.language) {
      setLocale(user.language);
    }
  }, [user?.language]);
  useEffect(() => {
    fetch(`/locales/${locale}.json`)
      .then((res) => res.json())
      .then((data) => setT(data))
      .catch(() => setT({}));
  }, [locale]);

  const translate = (key: string) => {
    if (!key) return "";
    const keys = key.split(".");
    let result: any = t;
    for (const k of keys) {
      result = result?.[k];
      if (result === undefined) return key; // fallback
    }
    return result;
  };

  const getBackendMessage = (
    key: string,
    type: "error" | "success" = "error",
  ) => {
    const text =
      translate(`backendMessages.${key}`) ||
      translate("backendMessages.PASSWORD_CHANGE_ERROR");

    return (
      <span
        className={`inline-block p-3 my-2 rounded max-w-md break-words ${
          type === "error"
            ? "bg-red-100 text-red-700"
            : "bg-green-100 text-green-700"
        } ${locale === "ar" ? "rtl text-right" : "ltr text-left"}`}
        role="alert"
        // يسمح بعرض HTML داخل الرسالة
        dangerouslySetInnerHTML={{ __html: text }}
      />
    );
  };

  const contextValue = useMemo(
    () => ({
      t,
      locale,
      setLocale,
      translate,
      getBackendMessage,
    }),
    [t, locale],
  );

  return (
    <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>
  );
};
