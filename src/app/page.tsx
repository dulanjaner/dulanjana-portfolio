import type { ReactNode } from "react";
import type { Metadata } from "next";

import Navbar from "@/components/Navbar";
import Achievements from "@/components/Achievements";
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

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "Dulanjana Kumarasinghe - Portfolio",
    title: "Dulanjana Kumarasinghe - Portfolio",
    description:
      "Portfolio of Dulanjana Kumarasinghe - Information Technology Undergraduate, Developer, and Technology Enthusiast.",
    url: "/",
  },
};

export default async function Home() {
  const portfolioData = await getPortfolioData();

  // Map supported section keys to their existing components.
  const sectionComponents: Record<string, ReactNode> = {
    hero: (
      <Hero
        profile={portfolioData.profile}
        socialLinks={portfolioData.socialLinks}
      />
    ),
    about: (
      <About
        profile={portfolioData.profile}
        education={portfolioData.education}
      />
    ),
    skills: <Skills categories={portfolioData.skills} preview />,
    projects: <Projects items={portfolioData.projects} preview />,
    experience: (
      <Experience
        items={portfolioData.experience}
        certificates={portfolioData.certificates}
      />
    ),
    education: <Education items={portfolioData.education} />,
    achievements: <Achievements items={portfolioData.achievements} />,
    contact: <Contact />,
  };

  // Display only visible, supported sections in admin-configured order.
  const visibleSections = [...portfolioData.sections]
    .filter(
      (section) =>
        section.is_visible &&
        Object.prototype.hasOwnProperty.call(
          sectionComponents,
          section.section_key
        )
    )
    .sort((a, b) => a.display_order - b.display_order);

  return (
    <>
      <ParticleBackground />
      <div id="top" />

      <ScrollIndicator />
      <Navbar sections={portfolioData.sections} profile={portfolioData.profile} />

      <main>
        {visibleSections.map((section) => (
          <div key={section.section_key}>
            {sectionComponents[section.section_key]}
          </div>
        ))}
      </main>

      <Footer profile={portfolioData.profile} />
    </>
  );
}
