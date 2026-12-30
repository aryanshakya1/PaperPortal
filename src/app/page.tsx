import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/landing/Hero";
import { ExperimentGallery } from "@/components/landing/ExperimentGallery";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { AboutSection } from "@/components/landing/AboutSection";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Hero />
        <ExperimentGallery />
        <HowItWorks />
        <AboutSection />
      </main>
      <Footer />
    </div>
  );
}
