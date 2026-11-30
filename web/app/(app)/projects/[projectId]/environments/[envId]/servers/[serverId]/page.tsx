import type { Metadata } from "next";
import { ServerDetailView } from "@/features/servers/server-detail-view";

export const metadata: Metadata = { title: "Server" };
export default function ServerPage() {
  return <ServerDetailView />;
}
