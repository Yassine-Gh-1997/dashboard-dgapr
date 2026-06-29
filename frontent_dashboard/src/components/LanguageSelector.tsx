"use client";

import { useState, useRef, useEffect } from "react";
import { useI18n } from "@/context/I18nContext";
import { ChevronDown } from "lucide-react";

// ── Language data ────────────────────────────────────────────
// Add a new language here and it appears everywhere automatically.
const LANGUAGES = [
  { code: "ar", label: "العربية", flag: "/images/dz.png" },
  { code: "fr", label: "Français", flag: "/images/fr.png" },
  { code: "en", label: "English", flag: "/images/usa.png" },
] as const;
type LocaleCode = (typeof LANGUAGES)[number]["code"];

function FlagLabel({
  flag,
  label,
  size = 20,
}: {
  flag: string;
  label: string;
  size?: number;
}) {
  return (
    <span className="flex items-center gap-2">
      <img
        src={flag}
        alt={label}
        // Fixed square so portrait/landscape flags don't distort
        style={{ width: size, height: size }}
        className="rounded-sm object-cover shrink-0"
      />
      <span className="leading-none">{label}</span>
    </span>
  );
}

export default function LanguageSelector() {
  const { locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);

  // Ref on the whole widget to detect clicks that land outside it
  const containerRef = useRef<HTMLDivElement>(null);

  // The full language object for the currently active locale
  const active = LANGUAGES.find((l) => l.code === locale) ?? LANGUAGES[0];

  useEffect(() => {
    function onOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, [open]);

  // ── Close on Escape ─────────────────────────────────────────
  useEffect(() => {
    function onEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [open]);

  function handleSelect(code: LocaleCode) {
    setLocale(code);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative right-4 z-50 pl-3 ml-5.5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="
          flex items-center gap-2
          bg-black/40 backdrop-blur-md
          border border-white/20
          text-white text-sm font-medium
          px-3 py-2 rounded-xl shadow-lg
          hover:bg-black/60
          focus:outline-none focus:ring-2 focus:ring-green-400
          transition-all duration-200
        "
      >
        <FlagLabel flag={active.flag} label={active.label} size={18} />
        {/* Chevron flips 180° when the panel is open */}
        <ChevronDown
          size={14}
          className={`text-green-400 transition-transform duration-200 ${open ? "rotate-180" : "rotate-0"}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Select language"
          className="
            absolute top-full right-0 mt-2 w-40
            bg-black/80 backdrop-blur-xl
            border border-white/15
            rounded-xl overflow-hidden shadow-2xl
          "
        >
          {LANGUAGES.map((lang) => {
            const isActive = lang.code === locale;
            return (
              <li
                key={lang.code}
                role="option"
                aria-selected={isActive}
                onClick={() => handleSelect(lang.code)}
                className={`
                  flex items-center justify-between
                  gap-3 px-4 py-3
                  text-sm font-medium cursor-pointer
                  transition-colors duration-150
                  ${
                    isActive
                      ? "bg-green-800/60 text-green-300"
                      : "text-white hover:bg-green-900/50 hover:text-green-200"
                  }
                `}
              >
                <FlagLabel flag={lang.flag} label={lang.label} size={20} />
                {/* Small dot confirms the active selection at a glance */}
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
