
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Skills from "@/components/Skills";
import Projects from "@/components/Projects";
import Experience from "@/components/Experience";
import Education from "@/components/Education";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import ScrollIndicator from "@/components/ScrollIndicator";
import ParticleBackground from "@/components/ParticleBackground";
import { getPortfolioData } from "@/lib/portfolio-data";

export const revalidate = 0;

export default async function Home() {
  const portfolioData = await getPortfolioData();

  return (
    <>
      <ParticleBackground />
      <div id="top" />

      <ScrollIndicator />
      <Navbar />

      <main>
        <Hero
          profile={portfolioData.profile}
          socialLinks={portfolioData.socialLinks}
        />

        <About profile={portfolioData.profile} />
        <Skills />
        <Projects preview />
        <Experience
          items={portfolioData.experience}
          certificates={portfolioData.certificates}
        />
        <Education items={portfolioData.education} />
        <Contact />
      </main>

      <Footer />
    </>
  );
}
