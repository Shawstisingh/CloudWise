import Navbar from "@/components/Navbar";
import DashboardClient from "@/components/DashboardClient";
import { DEFAULT_WORKLOAD } from "@/config/cloudwise";
import { estimateWorkload } from "@/lib/estimator";

export default function HomePage() {
  // Compute initial default estimate server-side so the dashboard loads with real numbers immediately.
  const initialEstimate = estimateWorkload(DEFAULT_WORKLOAD);

  return (
    <div className="min-h-screen bg-[#f4f8fd]">
      <Navbar />
      <DashboardClient initialEstimate={initialEstimate} />
    </div>
  );
}
