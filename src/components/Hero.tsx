"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Code2,
  FileText,
} from "lucide-react";
import type { Profile, SocialLink } from "@/types/database";
import ProfileCard from "@/components/ProfileCard";

const containerVariants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.14,
      delayChildren: 0.12,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 22,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: "easeOut" as const,
    },
  },
};

interface HeroProps {
  profile: Profile;
  socialLinks: SocialLink[];
}

export default function Hero({ profile, socialLinks }: HeroProps) {
  const reduceMotion = useReducedMotion();
  const trimmedResumeUrl = profile.resume_url?.trim() ?? "";
  const safeResumeUrl = /^(https?:\/\/|\/)/i.test(trimmedResumeUrl)
    ? trimmedResumeUrl
    : "";
  const isExternalResume = /^https?:\/\//i.test(safeResumeUrl);

  return (
    <section
      id="top"
      className="hero-section relative isolate flex min-h-[90vh] lg:min-h-screen scroll-mt-24 items-center justify-center overflow-hidden px-5 pb-12 pt-24 sm:px-8 lg:px-10"
    >
      {/* Background effects */}
      <div aria-hidden="true" className="hero-orb hero-orb-one" />
      <div aria-hidden="true" className="hero-orb hero-orb-two" />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 mx-auto grid w-full max-w-5xl items-center gap-8 lg:grid-cols-[minmax(280px,0.78fr)_minmax(0,1.22fr)] lg:gap-12"
      >
        {/* Profile card */}
        <motion.aside
          variants={itemVariants}
          whileHover={reduceMotion ? undefined : { y: -5 }}
          transition={{ duration: 0.3 }}
          className="mx-auto w-full max-w-sm lg:mx-0"
        >
          <ProfileCard profile={profile} socialLinks={socialLinks} />
        </motion.aside>

        {/* Introduction */}
        <motion.div
          variants={containerVariants}
          className="flex flex-col items-start gap-4 text-left lg:py-4"
        >
          {/* Welcome badge with icon */}
          <motion.div
            variants={itemVariants}
            className="inline-flex items-center gap-2.5"
          >
            <div className="icon-box !h-9 !w-9 shrink-0 !rounded-lg">
              <Code2 size={18} aria-hidden="true" />
            </div>

            <span className="rounded-full border border-cyan-400/25 bg-cyan-400/[0.08] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200">
              Welcome
            </span>
          </motion.div>

          <motion.div variants={itemVariants}>
            <p className="mb-1 text-xs font-medium tracking-[0.25em] text-slate-400 sm:text-sm">
              HELLO, I&apos;M
            </p>

            <h1 className="text-4xl font-black leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-[3.5rem]">
              {profile.first_name}
            </h1>

            <h2 className="gradient-text mt-1 text-3xl font-black leading-[1.08] tracking-[-0.035em] sm:text-4xl lg:text-[3rem]">
              {profile.last_name}
            </h2>

          </motion.div>

          {/* Introduction paragraph */}
          <motion.p
            variants={itemVariants}
            className="max-w-xl text-justify text-sm leading-7 text-slate-300 sm:text-base sm:leading-7"
          >
            {profile.short_bio}
          </motion.p>

          {/* Action buttons */}
          <motion.div
            variants={itemVariants}
            className="flex w-full flex-col gap-2.5 pt-1 sm:w-auto sm:flex-row"
          >
            <motion.a
              href="#projects"
              whileHover={reduceMotion ? undefined : { y: -2 }}
              whileTap={reduceMotion ? undefined : { scale: 0.98 }}
              className="primary-button inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            >
              Explore my projects
            </motion.a>

            {safeResumeUrl && (
              <motion.a
                href={safeResumeUrl}
                target={isExternalResume ? "_blank" : undefined}
                rel={isExternalResume ? "noopener noreferrer" : undefined}
                whileHover={reduceMotion ? undefined : { y: -2 }}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                className="secondary-button inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-100"
              >
                <FileText size={16} aria-hidden="true" />
                View CV
              </motion.a>
            )}
          </motion.div>

          {/* Highlights */}
          <motion.ul
            variants={itemVariants}
            className="mt-2 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-xs text-slate-400 sm:text-sm"
          >
            <li className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]"
              />
              Curious builder
            </li>

            <li className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]"
              />
              Continuous learner
            </li>

            <li className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]"
              />
              User-focused
            </li>
          </motion.ul>
        </motion.div>
      </motion.div>
    </section>
  );
}