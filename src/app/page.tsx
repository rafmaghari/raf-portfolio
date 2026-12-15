import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Skills from "@/components/sections/Skills";
import Portfolio from "@/components/sections/Portfolio";
import Animation from "@/components/sections/Animation";
import Experience from "@/components/sections/Experience";
import Contact from "@/components/sections/Contact";
import ProfilePortfolio from "@/components/ProfilePortfolio";

export default function Home() {
  return (
    <div>
      <Hero />
      <About />
      <Skills />
      <Portfolio />
      <Animation />
      <Experience />
      <Contact />
      <ProfilePortfolio />
    </div>
  );
}
