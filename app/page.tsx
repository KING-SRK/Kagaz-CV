import HeroSection from "../components/home/HeroSection";
import QuickSearchSection from "@/components/home/QuickSearchSection";
import HowItWorks from "@/components/home/HowItWorks";
import ServicesSection from "../components/home/ServicesSection";
import PrivacyTrustSection from "@/components/home/PrivacyTrustSection";

export default function Page() {
  return (
    <div>
      <HeroSection />
      <QuickSearchSection />
      <ServicesSection />
      <HowItWorks />
      <PrivacyTrustSection variant="home" />
    </div>
  );
}
