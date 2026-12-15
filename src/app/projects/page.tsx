import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Projects from "@/components/Projects";
import { getPortfolioData } from "@/lib/portfolio-data";

export const revalidate = 0;

export default async function ProjectsPage() {
  const portfolioData = await getPortfolioData();

  return (
    <>
      <Navbar sections={portfolioData.sections} profile={portfolioData.profile} />

      <main className="min-h-screen pt-24">
        <div className="mx-auto max-w-6xl px-6 pt-6">
          <Link
            href="/#projects"
            className="inline-flex items-center gap-2 text-sm text-sky-400 transition hover:text-sky-300"
          >
            <span aria-hidden="true">←</span>
            Back to Home
          </Link>
        </div>

        <Projects items={portfolioData.projects} />
      </main>

      <Footer profile={portfolioData.profile} />
    </>
  );
}
