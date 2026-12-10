"use client";

import { useEffect } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ExternalLink, X } from "lucide-react";
import CertificateIcon from "@/components/CertificateIcon";
import type { CertificateItem } from "@/types/database";

interface CertificateModalProps {
  certificate: CertificateItem | null;
  onClose: () => void;
}

export default function CertificateModal({
  certificate,
  onClose,
}: CertificateModalProps) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!certificate) return;

    const previousOverflow = document.body.style.overflow;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [certificate, onClose]);

  const hasDetails = Boolean(
    certificate?.subtitle_desc?.trim() || certificate?.credential_url
  );

  return (
    <AnimatePresence>
      {certificate && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${certificate.title} certificate preview`}
            initial={{
              opacity: 0,
              scale: reduceMotion ? 1 : 0.96,
              y: reduceMotion ? 0 : 12,
            }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: reduceMotion ? 1 : 0.96,
              y: reduceMotion ? 0 : 12,
            }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#0b1020] shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 p-4 sm:p-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="icon-box !h-10 !w-10 !rounded-xl">
                  <CertificateIcon name={certificate.icon_name} size={20} />
                </div>

                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-white">
                    {certificate.title}
                  </h3>

                  {certificate.issuer && (
                    <p className="mt-0.5 truncate text-sm text-gray-400">
                      {certificate.issuer}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:border-cyan-400/30 hover:bg-cyan-400/10 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                aria-label="Close certificate preview"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Certificate Content */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div className="relative h-[min(55vh,500px)] min-h-[200px] w-full">
                <Image
                  src={certificate.image_url}
                  alt={`${certificate.title} certificate`}
                  fill
                  sizes="100vw"
                  className="object-contain p-3 sm:p-5"
                />
              </div>

              {hasDetails && (
                <div className="border-t border-white/10 px-5 py-4">
                  {certificate.subtitle_desc?.trim() && (
                    <>
                      <h4 className="mb-2 text-sm font-semibold text-cyan-300">
                        Certificate Description
                      </h4>

                      <p className="whitespace-pre-line text-sm leading-7 text-slate-300">
                        {certificate.subtitle_desc}
                      </p>
                    </>
                  )}

                  {certificate.credential_url && (
                    <a
                      href={certificate.credential_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 text-sm text-sky-400 transition hover:text-sky-300"
                    >
                      Verify Certificate
                      <ExternalLink size={15} aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

