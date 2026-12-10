
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, X } from "lucide-react";
import type { CertificateItem } from "@/types/database";
import CertificateIcon from "@/components/CertificateIcon";

interface CertificatesGalleryProps {
    certificates: CertificateItem[];
}

export default function CertificatesGallery({
    certificates,
}: CertificatesGalleryProps) {
    const [selectedCertificate, setSelectedCertificate] =
        useState<CertificateItem | null>(null);

    // Handle Escape key and background scrolling
    useEffect(() => {
        if (!selectedCertificate) return;

        const previousOverflow = document.body.style.overflow;

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setSelectedCertificate(null);
            }
        };

        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleEscape);
        };
    }, [selectedCertificate]);

    return (
        <>
            {/* Certificate Gallery */}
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
                            onClick={() =>
                                setSelectedCertificate(certificate)
                            }
                            aria-label={`View ${certificate.title} certificate`}
                            className="glass group rounded-2xl border border-white/10 p-4 text-left transition hover:border-sky-400/40"
                        >
                            <div className="relative aspect-[16/11] w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/60">
                                <Image
                                    src={certificate.image_url}
                                    alt={`${certificate.title} certificate`}
                                    fill
                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                    className="object-cover transition duration-300 group-hover:scale-105"
                                />
                            </div>

                            <div className="mt-5 flex items-start justify-between gap-3">
                                <h2 className="text-lg font-bold transition group-hover:text-sky-300">
                                    {certificate.title}
                                </h2>

                                <CertificateIcon
                                    name={certificate.icon_name}
                                    size={20}
                                    className="mt-1 shrink-0 text-sky-400"
                                />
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

            {/* Full-size Certificate Preview */}
            <AnimatePresence>
                {selectedCertificate && (
                    <motion.div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedCertificate(null)}
                    >
                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            aria-label={`${selectedCertificate.title} certificate preview`}
                            initial={{
                                opacity: 0,
                                scale: 0.95,
                                y: 15,
                            }}
                            animate={{
                                opacity: 1,
                                scale: 1,
                                y: 0,
                            }}
                            exit={{
                                opacity: 0,
                                scale: 0.95,
                                y: 15,
                            }}
                            transition={{ duration: 0.2 }}
                            className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-[#0b1020] shadow-2xl"
                            onClick={(event) => event.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <div className="flex items-center justify-between gap-4 border-b border-white/10 p-4">
                                <div className="min-w-0">
                                    <h2 className="font-semibold text-white">
                                        {selectedCertificate.title}
                                    </h2>

                                    {selectedCertificate.issuer && (
                                        <p className="mt-1 text-sm text-gray-400">
                                            {selectedCertificate.issuer}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setSelectedCertificate(null)
                                    }
                                    className="shrink-0 rounded-full bg-white/10 p-2 transition hover:bg-white/20"
                                    aria-label="Close certificate preview"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Certificate Image */}
                            <div className="relative h-[55vh] min-h-[250px] w-full sm:h-[65vh]">
                                <Image
                                    src={selectedCertificate.image_url}
                                    alt={`${selectedCertificate.title} certificate`}
                                    fill
                                    sizes="100vw"
                                    className="object-contain p-4"
                                />
                            </div>

                            {/* Certificate Description */}
                            <div className="max-h-[25vh] overflow-y-auto border-t border-white/10 px-5 py-4">
                                <h3 className="mb-2 text-sm font-semibold text-cyan-300">
                                    Certificate Description
                                </h3>

                                <p className="text-sm leading-7 text-slate-300">
                                    {selectedCertificate.subtitle_desc}
                                </p>

                                {selectedCertificate.credential_url && (
                                    <a
                                        href={selectedCertificate.credential_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-4 inline-flex items-center gap-2 text-sm text-sky-400 transition hover:text-sky-300"
                                    >
                                        Verify Certificate
                                        <ExternalLink size={15} />
                                    </a>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
