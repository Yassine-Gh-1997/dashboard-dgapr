"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
// @ts-ignore
import "swiper/css";
// @ts-ignore
import "swiper/css/navigation";

import { getReport } from "@/lib/api/report";
import { getRouteByLabel } from "@/app/config/cardRoutes";
import { chunkArray } from "@/app/config/chunkArray";

// We import the same shared UI pieces
import { ClickableStatCard } from "../ui/card";
import { ErrorView } from "../ui/dialog";
import {
  DotIndicators,
  FooterTimer,
  LoadingScreen,
  NavButton,
  PageBackground,
  SlideCounter,
} from "../conditions/Dgdashboardshared ";

// ────────────────────────────────────────────────────────────────────────
//  Types for 3-Level Data
// ────────────────────────────────────────────────────────────────────────
interface NestedStats {
  [mainCategory: string]: {
    [subCategory: string]: {
      [label: string]: number;
    };
  };
}

interface SubGroup {
  subCategory: string;
  data: Record<string, number>;
}

interface NestedSection {
  mainCategory: string;
  subGroups: SubGroup[];
}

const SECTIONS_PER_SLIDE = 2; // Reduced because nested blocks are taller
const REFRESH_INTERVAL_SEC = 5 * 60;
const REPORT_KEY = "SDFE_QUERY"; // Change to your actual API key

// ────────────────────────────────────────────────────────────────────────
//  Helpers
// ────────────────────────────────────────────────────────────────────────
function statsToNestedSections(stats: NestedStats): NestedSection[] {
  return Object.entries(stats).map(([mainCategory, subCategories]) => {
    const subGroups = Object.entries(subCategories).map(
      ([subCategory, data]) => ({
        subCategory,
        data,
      }),
    );
    return { mainCategory, subGroups };
  });
}

// ────────────────────────────────────────────────────────────────────────
//  New Component: Clickable Nested Section Block
// ────────────────────────────────────────────────────────────────────────
function ClickableNestedSectionBlock({
  mainCategory,
  subGroups,
  blockDelay = 0,
  onCardClick,
}: {
  mainCategory: string;
  subGroups: SubGroup[];
  blockDelay?: number;
  onCardClick: (label: string) => void;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: blockDelay }}
      className="relative overflow-hidden rounded-2xl border border-green-700/40
                 bg-white/5 px-5 pb-6 pt-5 shadow-xl backdrop-blur-xl"
    >
      {/* Top Border Glow */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px
                   bg-gradient-to-r from-transparent via-green-400/50 to-transparent"
      />

      {/* Main Category Title */}
      <div className="mb-6 flex items-center gap-3">
        <div className="h-6 w-1.5 rounded-full bg-gradient-to-b from-green-400 to-green-700" />
        <h2 className="text-2xl font-extrabold text-white font-[Arial,sans-serif]">
          {mainCategory}
        </h2>
      </div>

      {/* Sub Categories & Cards */}
      <div className="space-y-6">
        {subGroups.map((group, idx) => {
          const entries = Object.entries(group.data);
          const cols = Math.min(entries.length, 6); // Max 4 columns for neatness

          return (
            <div key={group.subCategory}>
              {/* Sub Title */}
              <h3 className="mb-3 flex items-center gap-2 text-lg font-bold text-green-300 font-[Arial,sans-serif]">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                {group.subCategory}
              </h3>

              {/* Cards Grid */}
              <div
                className="grid gap-3"
                style={{
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                }}
              >
                {entries.map(([label, value], i) => (
                  <ClickableStatCard
                    key={label}
                    label={label}
                    value={value}
                    delay={blockDelay + idx * 0.1 + i * 0.05}
                    onClick={() => onCardClick(label)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}

// ────────────────────────────────────────────────────────────────────────
//  Main Dashboard Container
// ────────────────────────────────────────────────────────────────────────
export const EducationDashboardContainer: React.FC = () => {
  const router = useRouter();

  const [sections, setSections] = useState<NestedSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [nextRefreshIn, setNextRefreshIn] = useState(REFRESH_INTERVAL_SEC);
  const [activeSlide, setActiveSlide] = useState(0);

  const swiperRef = useRef<any>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw: NestedStats = await getReport(REPORT_KEY);
      setSections(statsToNestedSections(raw));
      setLastUpdated(new Date().toISOString());
      setNextRefreshIn(REFRESH_INTERVAL_SEC);
    } catch (err) {
      console.error("خطأ في جلب البيانات:", err);
      setError(err instanceof Error ? err.message : "خطأ غير معروف");
    } finally {
      setLoading(false);
    }
  }, []);

  const refetch = useCallback(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, REFRESH_INTERVAL_SEC * 1000);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    const timer = setInterval(
      () =>
        setNextRefreshIn((prev) =>
          prev > 0 ? prev - 1 : REFRESH_INTERVAL_SEC,
        ),
      1000,
    );
    return () => clearInterval(timer);
  }, []);

  const handleCardClick = useCallback(
    (label: string) => {
      const route = getRouteByLabel(label);
      if (!route) return;
      router.push(`/dashboard/edu/list/${route.key}`); // Update this path as needed
    },
    [router],
  );

  const slideGroups = chunkArray(sections, SECTIONS_PER_SLIDE);

  if (loading) return <LoadingScreen />;
  if (error) return <ErrorView error={error} onRetry={refetch} />;

  return (
    <div
      dir="rtl"
      className="relative min-h-screen overflow-hidden
                 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))]
                 from-green-900 via-black to-black"
    >
      <PageBackground />

      <div className="relative z-10 flex min-h-screen flex-col px-4 py-8 md:px-8">
        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mb-8 text-center"
        >
          <div className="inline-flex flex-col items-center gap-1">
            <div className="h-px w-32 bg-gradient-to-r from-transparent via-green-400 to-transparent" />
            <h1
              className="bg-gradient-to-b from-white to-white/60 bg-clip-text
                         text-4xl font-extrabold tracking-tight text-transparent md:text-5xl"
            >
              إحصائيات التعليم والتكوين
            </h1>
            <p className="mt-1 text-sm font-[Arial,sans-serif] text-white/40">
              المديرية الفرعية للتكوين و تشغيل المساجين{" "}
            </p>
            <div className="h-px w-32 bg-gradient-to-r from-transparent via-green-400 to-transparent" />
          </div>

          <DotIndicators
            count={slideGroups.length}
            active={activeSlide}
            onDotClick={(i) => swiperRef.current?.slideTo(i)}
          />
        </motion.div>

        {/* Swiper */}
        <div className="relative flex-1 px-2 md:px-12">
          <NavButton
            ref={prevRef}
            label="الشريحة السابقة"
            symbol="❮"
            side="right"
          />
          <NavButton
            ref={nextRef}
            label="الشريحة التالية"
            symbol="❯"
            side="left"
          />

          <Swiper
            modules={[Navigation]}
            slidesPerView={1}
            spaceBetween={24}
            speed={700}
            className="w-full overflow-hidden"
            onBeforeInit={(swiper) => {
              if (
                swiper.params.navigation &&
                typeof swiper.params.navigation !== "boolean"
              ) {
                swiper.params.navigation.prevEl = prevRef.current;
                swiper.params.navigation.nextEl = nextRef.current;
              }
            }}
            onSwiper={(s) => {
              swiperRef.current = s;
            }}
            onSlideChange={(s) => setActiveSlide(s.activeIndex)}
          >
            {slideGroups.map((group, slideIdx) => (
              <SwiperSlide key={slideIdx}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={slideIdx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.4 }}
                    className="space-y-6"
                  >
                    <SlideCounter
                      current={slideIdx + 1}
                      total={slideGroups.length}
                    />

                    {group.map((section, sectionIdx) => (
                      <ClickableNestedSectionBlock
                        key={section.mainCategory}
                        mainCategory={section.mainCategory}
                        subGroups={section.subGroups}
                        blockDelay={sectionIdx * 0.15}
                        onCardClick={handleCardClick}
                      />
                    ))}
                  </motion.div>
                </AnimatePresence>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        <FooterTimer nextRefreshIn={nextRefreshIn} lastUpdated={lastUpdated} />
      </div>
    </div>
  );
};
