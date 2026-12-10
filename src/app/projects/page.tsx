
import Projects from "@/components/Projects";
import { getPortfolioData } from "@/lib/portfolio-data";

export const revalidate = 0;

export default async function ProjectsPage() {
  const portfolioData = await getPortfolioData();

  return (
    <main>
      <Projects items={portfolioData.projects} />
    </main>
  );
}
