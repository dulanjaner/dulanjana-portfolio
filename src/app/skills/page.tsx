import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Skills from "@/components/Skills";
import { getPortfolioData } from "@/lib/portfolio-data";

export const revalidate = 0;

export default async function SkillsPage() {
  const portfolioData = await getPortfolioData();

  return (
    <>
      <Navbar sections={portfolioData.sections} profile={portfolioData.profile} />

      <main className="min-h-screen pt-24">
        <div className="mx-auto max-w-5xl px-5 pt-6 sm:px-8 lg:px-12">
          <Link
            href="/#skills"
            className="inline-flex items-center gap-2 text-sm text-sky-400 transition hover:text-sky-300"
          >
            <span aria-hidden="true">←</span>
            Back to Home
          </Link>
        </div>

        <Skills categories={portfolioData.skills} />
      </main>

      <Footer profile={portfolioData.profile} />
    </>
  );
}
