import LandingPage from "@/components/landing-page";
import { LEGAL_COVERAGE_STATS } from "@/lib/legal-coverage";

export default function HomePage() {
  return <LandingPage coverageStats={LEGAL_COVERAGE_STATS} />;
}
