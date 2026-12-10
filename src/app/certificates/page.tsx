import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CertificatesGallery from "@/components/CertificatesGallery";
import { getPortfolioData } from "@/lib/portfolio-data";


export default async function CertificatesPage() {
    const portfolioData = await getPortfolioData();
    const certificates = portfolioData.certificates;

    return (
        <>
            <Navbar />

            <main className="min-h-screen bg-[#030b22] px-6 pb-24 pt-32 text-white">
                <div className="mx-auto max-w-6xl">
                    <Link
                        href="/#certificates"
                        className="mb-8 inline-flex items-center gap-2 text-sm text-sky-400 transition hover:text-sky-300"
                    >
                        <span aria-hidden="true">←</span>
                        Back to Home
                    </Link>

                    {/* Page heading */}
                    <header className="mb-12">
                        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-sky-400">
                            Achievements & Learning
                        </p>

                        <h1 className="text-2xl font-bold sm:text-3xl lg:text-4xl">
                            My Certificates
                        </h1>

                        <p className="mt-4 max-w-2xl leading-relaxed text-gray-400">
                            Explore my certifications and completed learning achievements.
                            Select a certificate to view it in a larger format.
                        </p>
                    </header>

                    {/* Certificate gallery */}
                    <CertificatesGallery certificates={certificates} />

                </div>
            </main>

            <Footer />
        </>
    );
}