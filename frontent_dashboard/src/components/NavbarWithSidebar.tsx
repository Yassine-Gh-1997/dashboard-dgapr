"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronDown, LogOut, User, Settings } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useI18n } from "@/context/I18nContext";
import LanguageSelector from "./LanguageSelector";
import { useAuth } from "@/context/AuthContext";
import { MENU_DATA, MenuItem } from "../../public/config/data";
import { SidebarHeader } from "./ui/headings";
import { IconBox } from "./ui/floatingOrb";
import { useVisibility } from "@/hooks/useVisibility2";
import { UserDropdown } from "./ui/userDropDown";

const THEME = {
  navBg:
    "sticky top-0 z-40 border-b border-green-700/40 bg-white/5 backdrop-blur-xl rounded-2xl m-2",
  navBtn:
    "border border-green-700/30 bg-white/5 hover:bg-white/10 hover:border-green-500/50 text-white/80 hover:text-white",
  navBtnActive: "border-green-500/60 bg-green-500/20 text-white",
  sidebarBg:
    "bg-gradient-to-b from-green-950/95 via-black/90 to-green-950/95 backdrop-blur-2xl",
  rootIdle: "text-white/75 hover:text-white hover:bg-white/8",
  rootActive: "text-green-300 bg-green-500/15",
  subIdle: "text-white/55 hover:text-white/90 hover:bg-white/6",
  subActive: "text-green-300 bg-green-500/10",
} as const;

type NavbarProps = {
  isSidebarOpen: boolean;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  activeMenu: string | null;
  setActiveMenu: React.Dispatch<React.SetStateAction<string | null>>;
  username?: string;
  logoSrc?: string;
  onLogout?: () => void;
};

function RecursiveMenu({
  items,
  depth = 0,
  isRtl,
}: {
  items: MenuItem[];
  depth?: number;
  isRtl: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { translate } = useI18n();
  const [openIdx, setOpenIdx] = useState<number[]>([]);

  const toggle = (i: number) =>
    setOpenIdx((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));

  const accordionLine = isRtl
    ? "mr-5 border-r border-green-500/20 pr-3"
    : "ml-5 border-l border-green-500/20 pl-3";

  const textAlign = isRtl ? "text-right" : "text-left";
  const isRoot = depth === 0;

  return (
    <ul className="space-y-1">
      {items.map((item, i) => {
        const Icon = item.icon;
        const isOpen = openIdx.includes(i);
        const isActive = !!item.path && pathname === item.path;

        return (
          <li key={i}>
            <motion.button
              whileHover={{ x: isRtl ? -3 : 3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                if (item.children) toggle(i);
                else if (item.path) router.push(item.path);
              }}
              className={`
                group w-full flex items-center gap-3 rounded-xl transition-all duration-150
                ${isRoot ? "px-3 py-2.5" : "px-2.5 py-2"}
                ${
                  isRoot
                    ? isActive
                      ? THEME.rootActive
                      : THEME.rootIdle
                    : isActive
                      ? THEME.subActive
                      : THEME.subIdle
                }
              `}
            >
              {Icon && (
                <IconBox
                  icon={<Icon size={isRoot ? 18 : 15} />}
                  isActive={isActive}
                  isRoot={isRoot}
                />
              )}
              <span
                className={`flex-1 leading-tight ${textAlign} ${isRoot ? "text-sm font-semibold" : "text-xs font-medium"}`}
              >
                {translate(item.titleKey)}
              </span>
              {item.children && (
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.22 }}
                  className={`shrink-0 transition-colors ${isOpen || isActive ? "text-green-400" : "text-white/25 group-hover:text-white/50"}`}
                >
                  <ChevronDown size={13} />
                </motion.span>
              )}
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0 shadow-[0_0_6px_rgba(74,222,128,0.9)]" />
              )}
            </motion.button>

            <AnimatePresence>
              {isOpen && item.children && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className={`mt-1 mb-1 ${accordionLine}`}>
                    <RecursiveMenu
                      items={item.children}
                      depth={depth + 1}
                      isRtl={isRtl}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}


export default function NavbarWithSidebar({
  isSidebarOpen,
  setIsSidebarOpen,
  activeMenu,
  setActiveMenu,
  username = "المستخدم",
  logoSrc = "/images/logo_dgapr.png",
  onLogout = () => console.log("logout"),
}: NavbarProps) {
  const { translate, locale } = useI18n();
  const { user, loading } = useAuth();
  const { filterMenu } = useVisibility();

  const displayName = loading
    ? "..."
    : user?.email || user?.full_name || username;
  const userType = loading ? "..." : user?.account_type || username;
  const isRtl = locale === "ar";
  const pageDir = isRtl ? "rtl" : "ltr";

  const VISIBLE_MENU = filterMenu(MENU_DATA);
  const currentMenu =
    VISIBLE_MENU.find((m) => m.titleKey === activeMenu) ?? null;

  const handleOpen = (titleKey: string) => {
    if (activeMenu === titleKey && isSidebarOpen) setIsSidebarOpen(false);
    else {
      setActiveMenu(titleKey);
      setIsSidebarOpen(true);
    }
  };

  const sidebarFrom = isRtl
    ? { x: "100%", opacity: 0 }
    : { x: "-100%", opacity: 0 };
  const sidebarTo = { x: 0, opacity: 1 };
  const sidebarExit = isRtl
    ? { x: "100%", opacity: 0 }
    : { x: "-100%", opacity: 0 };
  const sidebarPosition = isRtl ? "right-0" : "left-0";
  const sidebarRadius = isRtl ? "rounded-l-[28px]" : "rounded-r-[28px]";

  return (
    <div dir={pageDir}>
      {/* NAVBAR */}
      <nav className={THEME.navBg}>
        <div className="h-px w-full bg-gradient-to-r from-transparent via-green-400/50 to-transparent" />
        <div className="flex items-center justify-between px-4 md:px-6 py-3 gap-4">
          {/* الشعار — بدون تغيير */}
          <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0 ring-2 ring-green-400/20 hover:ring-green-400/50 transition-all">
            <img
              src={logoSrc}
              alt="logo"
              className="w-full h-full object-contain"
            />
          </div>

          {/* أزرار القوائم — بدون تغيير */}
          <div className="flex-1 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-2 min-w-max mx-auto w-fit pt-2">
              {VISIBLE_MENU.map((item, idx) => {
                const isActive = activeMenu === item.titleKey && isSidebarOpen;
                return (
                  <motion.button
                    key={idx}
                    whileHover={{ y: -2, scale: 1.04 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleOpen(item.titleKey)}
                    className={`
                      relative group flex items-center gap-2
                      px-3 md:px-4 py-2 rounded-xl
                      text-xs md:text-sm font-bold
                      transition-all duration-300 whitespace-nowrap
                      ${isActive ? THEME.navBtnActive : THEME.navBtn}
                    `}
                  >
                    <span
                      className={`absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full bg-green-400 shadow-[0_0_12px_rgba(74,222,128,0.95)] transition-all duration-300 ${isActive ? "opacity-100 scale-100" : "opacity-0 scale-0 group-hover:opacity-100 group-hover:scale-100"}`}
                    />
                    <span
                      className={`transition-colors duration-300 ${isActive ? "text-green-400" : "text-white/50 group-hover:text-green-300"}`}
                    >
                      {item.icon &&
                        (() => {
                          const Icon = item.icon;
                          return <Icon size={18} />;
                        })()}
                    </span>
                    {translate(item.titleKey)}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* ★ التغيير الوحيد في الـ Navbar:
              استُبدلت بطاقة المستخدم الثابتة (div) بـ UserDropdown
              الذي يحتوي على نفس البطاقة + dropdown بزر الخروج       */}
          <div className="flex items-center gap-2 shrink-0">
            <UserDropdown
              displayName={displayName}
              onLogout={onLogout}
              isRtl={isRtl}
              userType={userType}
            />
            <LanguageSelector />
          </div>
        </div>
      </nav>

      {/* SIDEBAR — بدون أي تغيير */}
      <AnimatePresence>
        {isSidebarOpen && currentMenu && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 bg-black/40 z-40"
              onClick={() => setIsSidebarOpen(false)}
            />
            <motion.aside
              dir={pageDir}
              initial={sidebarFrom}
              animate={sidebarTo}
              exit={sidebarExit}
              transition={{ type: "spring", stiffness: 90, damping: 22 }}
              className={`fixed top-0 ${sidebarPosition} h-full z-50 w-80 sm:w-96 flex flex-col ${sidebarRadius} border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.7)] ${THEME.sidebarBg}`}
            >
              <SidebarHeader
                logoSrc={logoSrc}
                menuTitle={translate(currentMenu.titleKey)}
                onClose={() => setIsSidebarOpen(false)}
                isRtl={isRtl}
              />

              <div className="flex-1 overflow-y-auto px-4 pb-4 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/8">
                <p
                  className={`text-white/25 text-xs font-bold tracking-widest uppercase mb-3 px-1 ${isRtl ? "text-right" : "text-left"}`}
                >
                  {translate("nav.menuLabel")}
                </p>
                {currentMenu.children ? (
                  <RecursiveMenu items={currentMenu.children} isRtl={isRtl} />
                ) : (
                  <div className="flex flex-col items-center py-12 text-white/20">
                    <Settings size={32} className="mb-2 opacity-30" />
                    <p className="text-sm">—</p>
                  </div>
                )}
              </div>

              <div className="shrink-0 p-4 border-t border-white/8">
                <motion.button
                  whileHover={{ x: isRtl ? -4 : 4 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onLogout}
                  className="group w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/4 hover:bg-red-500/12 border border-transparent hover:border-red-500/20 text-white/45 hover:text-red-300 transition-all duration-200"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/5 group-hover:bg-red-500/15 flex items-center justify-center shrink-0 transition-all">
                    <LogOut size={16} />
                  </div>
                  <span
                    className="font-semibold text-sm"
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                  >
                    {translate("nav.logout")}
                  </span>
                </motion.button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
