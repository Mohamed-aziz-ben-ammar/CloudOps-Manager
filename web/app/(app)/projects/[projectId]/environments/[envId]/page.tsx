import type { Metadata } from "next";
import { EnvironmentDetailView } from "@/features/environments/environment-detail-view";

export const metadata: Metadata = { title: "Environment" };
export default function EnvironmentPage() {
  return <EnvironmentDetailView />;
}
