import type { Metadata } from "next";
import { EnvironmentsView } from "@/features/environments/environments-view";

export const metadata: Metadata = { title: "Environments" };
export default function Page() {
  return <EnvironmentsView />;
}
