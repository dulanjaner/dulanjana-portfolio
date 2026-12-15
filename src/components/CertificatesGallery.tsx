"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import CertificateIcon from "@/components/CertificateIcon";
import CertificateModal from "@/components/CertificateModal";
import type { CertificateItem } from "@/types/database";

interface CertificatesGalleryProps {
  certificates: CertificateItem[];
}

export default function CertificatesGallery({
  certificates,
}: CertificatesGalleryProps) {
  const [selectedCertificate, setSelectedCertificate] =
    useState<CertificateItem | null>(null);

  return (
    <>
      {certificates.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {certificates.map((certificate, index) => (
            <motion.button
              key={certificate.id}
              type="button"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.45,
                delay: index * 0.1,
              }}
              whileHover={{ y: -6 }}
              onClick={() => setSelectedCertificate(certificate)}
              aria-label={`View ${certificate.title} certificate`}
              className="glass group rounded-2xl border border-white/10 p-4 text-left transition hover:border-sky-400/40"
            >
              <div className="relative aspect-[16/11] w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/60">
                <Image
                  src={certificate.image_url}
                  alt={`${certificate.title} certificate`}
                  fill
                  loading={index === 0 ? "eager" : "lazy"}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
              </div>

              <div className="mt-5 flex items-start justify-between gap-3">
                <h2 className="text-lg font-bold text-white transition group-hover:text-sky-300">
                  {certificate.title}
                </h2>

                <div className="icon-box !h-9 !w-9 !rounded-lg">
                  <CertificateIcon name={certificate.icon_name} size={20} />
                </div>
              </div>

              <p className="mt-2 text-sm text-gray-400">
                {certificate.issuer || "Issuing organization not specified"}
              </p>
            </motion.button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-12 text-center">
          <p className="text-gray-400">
            No certificates are available at the moment.
          </p>
        </div>
      )}

      {/* Full-size Certificate Preview Modal */}
      <CertificateModal
        certificate={selectedCertificate}
        onClose={() => setSelectedCertificate(null)}
      />
    </>
  );
}
