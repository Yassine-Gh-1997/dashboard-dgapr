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
import { ClickableSectionBlock } from "../ui/card";
import { ErrorView } from "../ui/dialog";
import {
  DotIndicators,
  FooterTimer,
  LoadingScreen,
  NavButton,
  PageBackground,
  SlideCounter,
} from "../conditions/Dgdashboardshared ";

// ─────────────────────────────────────────────────────────────
//  Types
// ─────────────────────────────────────────────────────────────
interface SDRSStats {
  [category: string]: { [label: string]: number };
}

interface Section {
  category: string;
  data: Record<string, number>;
  isWarning: boolean;
}

// ─────────────────────────────────────────────────────────────
//  Constants
// ─────────────────────────────────────────────────────────────
const SECTIONS_PER_SLIDE = 4;
const WARNING_CATEGORY = "التحذيرات";
const REFRESH_INTERVAL_SEC = 5 * 60;
const REPORT_KEY = "SDRS_QUERY";

// ─────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────
function statsToSections(stats: SDRSStats): Section[] {
  return Object.entries(stats).map(([category, data]) => ({
    category,
    data,
    isWarning: category === WARNING_CATEGORY,
  }));
}

// ─────────────────────────────────────────────────────────────
//  SDRSDashboardContainer
// ─────────────────────────────────────────────────────────────
export const SDRSDashboardContainer: React.FC = () => {
  const router = useRouter();

  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [nextRefreshIn, setNextRefreshIn] = useState(REFRESH_INTERVAL_SEC);
  const [activeSlide, setActiveSlide] = useState(0);

  const swiperRef = useRef<any>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // ── Data fetching ─────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw: SDRSStats = await getReport(REPORT_KEY);
      setSections(statsToSections(raw));
      setLastUpdated(new Date().toISOString());
      setNextRefreshIn(REFRESH_INTERVAL_SEC);
    } catch (err) {
      console.error("خطأ في جلب بيانات SDRS:", err);
      setError(err instanceof Error ? err.message : "خطأ غير معروف");
    } finally {
      setLoading(false);
    }
  }, []);

  const refetch = useCallback(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  // ── Auto-refresh ──────────────────────────────────────────
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, REFRESH_INTERVAL_SEC * 1000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // ── Countdown timer ───────────────────────────────────────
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

  // ── Navigation handler ────────────────────────────────────
  const handleCardClick = useCallback(
    (label: string) => {
      const route = getRouteByLabel(label);
      if (!route) return;
      router.push(`/dashboard/dg/list/${route.key}`);
    },
    [router],
  );

  // ── Slides ────────────────────────────────────────────────
  const slideGroups = chunkArray(sections, SECTIONS_PER_SLIDE);

  // ── Guards ────────────────────────────────────────────────
  if (loading) return <LoadingScreen />;
  if (error) return <ErrorView error={error} onRetry={refetch} />;

  // ─────────────────────────────────────────────────────────
  return (
    <div
      dir="rtl"
      className="relative min-h-screen overflow-hidden
                 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))]
                 from-green-900 via-black to-black"
    >
      <PageBackground />

      <div className="relative z-10 flex min-h-screen flex-col px-4 py-8 md:px-8">
        {/* ── Page header ── */}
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
              الإفراج المشروط والحرية النصفية
            </h1>
            <p className="mt-1 text-sm text-white/40 font-[Arial,sans-serif]">
              المديرية الفرعية لبرامج إعادة الإدماج الاجتماعي للمحبوسين{" "}
            </p>
            <div className="h-px w-32 bg-gradient-to-r from-transparent via-green-400 to-transparent" />
          </div>

          <DotIndicators
            count={slideGroups.length}
            active={activeSlide}
            onDotClick={(i) => swiperRef.current?.slideTo(i)}
          />
        </motion.div>

        {/* ── Swiper ── */}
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
                    className="space-y-5"
                  >
                    <SlideCounter
                      current={slideIdx + 1}
                      total={slideGroups.length}
                    />

                    {group.map((section) => (
                      <ClickableSectionBlock
                        key={section.category}
                        category={section.category}
                        data={section.data}
                        blockDelay={0}
                        warningCat={section.isWarning}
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
