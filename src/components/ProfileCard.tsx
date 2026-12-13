"use client";

import {
  FaEnvelope,
  FaFacebook,
  FaGithub,
  FaGlobe,
  FaInstagram,
  FaLink,
  FaLinkedin,
  FaPhone,
  FaWhatsapp,
  FaYoutube,
} from "react-icons/fa";
import { GraduationCap } from "lucide-react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import type { IconType } from "react-icons";
import type { Profile, SocialLink } from "@/types/database";

const socialIconMap: Record<string, IconType> = {
  FaEnvelope,
  FaFacebook,
  FaGithub,
  FaGlobe,
  FaInstagram,
  FaLink,
  FaLinkedin,
  FaPhone,
  FaWhatsapp,
  FaYoutube,
};

const hoverColorMap: Record<string, string> = {
  "hover:text-cyan-400": "hover:text-cyan-400",
  "hover:text-sky-400": "hover:text-sky-400",
  "hover:text-blue-400": "hover:text-blue-400",
  "hover:text-blue-500": "hover:text-blue-500",
  "hover:text-purple-400": "hover:text-purple-400",
  "hover:text-pink-400": "hover:text-pink-400",
  "hover:text-green-400": "hover:text-green-400",
  "hover:text-red-400": "hover:text-red-400",
  "hover:text-orange-400": "hover:text-orange-400",
  "hover:text-white": "hover:text-white",
};

function toDisplayCase(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

interface ProfileCardProps {
  profile: Profile;
  socialLinks: SocialLink[];
}

export default function ProfileCard({
  profile,
  socialLinks,
}: ProfileCardProps) {
  const reduceMotion = useReducedMotion();
  const activeSocialLinks = socialLinks
    .filter((link) => link.is_active)
    .sort((a, b) => a.display_order - b.display_order);

  const emailLink = activeSocialLinks.find(
    (link) =>
      link.platform.toLowerCase() === "email" ||
      link.url.toLowerCase().startsWith("mailto:")
  );
  const otherSocialLinks = activeSocialLinks.filter(
    (link) => link !== emailLink
  );

  return (
    <div className="profile-card relative flex min-h-[490px] flex-col justify-end overflow-hidden rounded-[2rem] sm:min-h-[530px]">
      <Image
        src={profile.avatar_url || "/resources/me.jpg"}
        alt={`Portrait of ${profile.full_name}`}
        fill
        unoptimized
        className="profile-image object-cover object-[center_24%]"
        sizes="(max-width: 1024px) 100vw, 384px"
        priority
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(4, 12, 30, 0.05) 20%, rgba(4, 12, 30, 0.2) 42%, rgba(4, 10, 26, 0.88) 70%, #050b19 100%)",
        }}
      />

      <div className="relative z-10 p-[30px_26px_26px]">
        <p className="whitespace-nowrap text-[clamp(1rem,5vw,1.4rem)] font-extrabold leading-tight tracking-tight text-white">
          {toDisplayCase(profile.first_name)}{" "}
          <span className="text-sky-400">
            {toDisplayCase(profile.last_name)}
          </span>
        </p>

        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
          <GraduationCap
            size={14}
            className="shrink-0 text-sky-400"
            aria-hidden="true"
          />
          <span>{profile.professional_title}</span>
        </p>

        <div className="mt-5">
          <motion.a
            href="#contact"
            whileHover={reduceMotion ? undefined : { scale: 1.02 }}
            whileTap={reduceMotion ? undefined : { scale: 0.98 }}
            className="connect-link inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-xs font-semibold sm:text-sm"
          >
            <FaEnvelope size={14} aria-hidden="true" />
            Let&apos;s connect
          </motion.a>
        </div>

        {otherSocialLinks.length > 0 && (
          <div className="mt-5 flex justify-end border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-end gap-2">
              {otherSocialLinks.map((link, index) => {
                const Icon = socialIconMap[link.icon_name] ?? FaLink;
                const external = /^https?:\/\//i.test(link.url);
                const hoverClass = hoverColorMap[link.hover_color_class] ?? "";
                const className = `flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[rgba(94,157,213,0.32)] bg-[rgba(10,27,52,0.72)] text-slate-200 transition-colors duration-300 hover:border-cyan-400/50 hover:bg-slate-800 ${hoverClass}`;

                return (
                  <motion.a
                    key={link.id}
                    href={link.url}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noopener noreferrer" : undefined}
                    aria-label={link.label}
                    title={link.label}
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.75 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.55 + index * 0.07, duration: 0.25 }}
                    whileHover={reduceMotion ? undefined : { scale: 1.08, y: -2 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                    className={className}
                  >
                    <Icon size={14} />
                  </motion.a>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
