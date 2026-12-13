"use client";

import Image from "next/image";
import { Award, CalendarDays } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { AchievementItem } from "@/types/database";

interface AchievementsProps {
  items: AchievementItem[];
}

export default function Achievements({ items }: AchievementsProps) {
  const reduceMotion = useReducedMotion();
  const visibleItems = [...items]
    .filter((item) => item.is_visible)
    .sort((a, b) => a.display_order - b.display_order);

  if (visibleItems.length === 0) return null;

  return (
    <section
      id="achievements"
      className="relative scroll-mt-24 overflow-hidden px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-amber-400/[0.06] blur-[120px]"
      />

      <div className="relative mx-auto max-w-6xl">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.45 }}
          viewport={{ once: true, amount: 0.15 }}
          className="mb-7 sm:mb-8"
        >
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-amber-300 sm:text-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
            Recognition
          </span>
          <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
            Achievements <span className="gradient-text">&amp; Honors</span>
          </h2>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item, index) => (
            <motion.article
              key={item.id}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.4,
                delay: reduceMotion ? 0 : index * 0.08,
              }}
              viewport={{ once: true, amount: 0.12 }}
              className="glass rounded-2xl border border-white/10 p-5 transition-colors hover:border-amber-400/30 sm:p-6"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
                  {item.badge_url ? (
                    <Image
                      src={item.badge_url}
                      alt=""
                      width={44}
                      height={44}
                      unoptimized
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Award size={21} aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0">
                  <h3 className="font-semibold leading-snug text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-400">
                    {item.organization}
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-amber-200/80">
                    <CalendarDays size={14} aria-hidden="true" />
                    {item.date_or_year}
                  </p>
                </div>
              </div>

              {item.description && (
                <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-300">
                  {item.description}
                </p>
              )}
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
