import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/placeholder-page";

export const metadata: Metadata = { title: "Schedule · Your Deadlines" };

export default function SchedulePage() {
  return (
    <PlaceholderPage
      title="Schedule"
      description="Classes, study sessions, and other activities, including weekly repeats."
    />
  );
}
