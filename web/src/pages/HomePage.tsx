import { HeroSection } from "@/components/sections/HeroSection";
import { TrustedBrandsSection } from "@/components/sections/TrustedBrandsSection";
import { FeaturesSection } from "@/components/sections/FeaturesSection";
import { ServiceCategoriesSection } from "@/components/sections/ServiceCategoriesSection";
import { ServicesShowcaseSection } from "@/components/sections/ServicesShowcaseSection";
import { StatsSection } from "@/components/sections/StatsSection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { GallerySection } from "@/components/sections/GallerySection";
import { FAQSection } from "@/components/sections/FAQSection";
import { CTASection } from "@/components/sections/CTASection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <TrustedBrandsSection />
      <FeaturesSection />
      <ServiceCategoriesSection />
      <ServicesShowcaseSection />
      <StatsSection />
      <TestimonialsSection />
      <GallerySection />
      <FAQSection />
      <CTASection />
    </>
  );
}
