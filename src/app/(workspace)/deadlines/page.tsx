import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/placeholder-page";

export const metadata: Metadata = { title: "Deadlines · Your Deadlines" };

export default function DeadlinesPage() {
  return (
    <PlaceholderPage
      title="Deadlines"
      description="Things to finish by a date, grouped into overdue, today, upcoming, and completed."
    />
  );
}
