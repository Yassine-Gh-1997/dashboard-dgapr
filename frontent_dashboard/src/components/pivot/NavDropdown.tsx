/**
 * NavDropdown.tsx
 * ───────────────
 * A glass-morphism dropdown button that reveals 3 navigation links.
 *
 * HOW IT CONNECTS:
 *   Dropped into PivotPage's top bar.
 *   Uses Next.js <Link> for client-side routing.
 *   Edit `NAV_LINKS` below to point to your real routes.
 */

"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

// ── Edit these to match your real routes ─────────────────────────────────────C:\Users\dgapr\Documents\GitHub\STAT\app\core\pages\statistique\sds_page.tsx
const NAV_LINKS = [
  {
    label: " بمختلف المعايير",
    href: "/dashboard/pages/statistique/different_standard_page",
  },
  {
    label: " المودعين الجدد",
    href: "/dashboard/pages/statistique/new_entry_page",
  },

  { label: "المفرج عنهم", href: "/dashboard/pages/statistique/released" },
  { label: "قضايا المخدرات", href: "/reports" },
  { label: "الحبس المؤقت", href: "/reportses" },
];
// ─────────────────────────────────────────────────────────────────────────────

export function NavDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      {/* Trigger button */}
      <motion.button
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className="flex items-center gap-2 rounded-xl border border-green-600/30 bg-green-700/15
                   px-4 py-2.5 text-sm font-semibold text-green-300 backdrop-blur-sm
                   transition-all duration-200 hover:border-green-500/50 hover:bg-green-700/30"
      >
        {/* Grid icon */}
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M3 3h7v7H3zm11 0h7v7h-7zm0 11h7v7h-7zM3 14h7v7H3z" />
        </svg>
        التنقل
        {/* Chevron that rotates when open */}
        <motion.svg
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="h-3.5 w-3.5 text-green-400/60"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </motion.svg>
      </motion.button>

      {/* Dropdown panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute left-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-2xl
                       border border-green-700/30 bg-[#071a0f]/90 shadow-2xl backdrop-blur-xl"
          >
            {/* Top shimmer line */}
            <div className="h-px bg-linear-to-r from-transparent via-green-400/40 to-transparent" />

            {NAV_LINKS.map((link, i) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-4 py-3 text-sm text-white/70
                           transition-colors duration-150 hover:bg-green-900/40 hover:text-green-300"
              >
                {/* Small dot accent */}
                <span className="h-1.5 w-1.5 rounded-full bg-green-500/50" />
                {link.label}
              </Link>
            ))}

            {/* Bottom shimmer line */}
            <div className="h-px bg-linear-to-r from-transparent via-green-400/20 to-transparent" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
