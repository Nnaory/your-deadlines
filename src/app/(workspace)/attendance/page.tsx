import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/placeholder-page";

export const metadata: Metadata = { title: "Attendance · Your Deadlines" };

export default function AttendancePage() {
  return (
    <PlaceholderPage
      title="Attendance"
      description="Meetings per course and whether you attended each one."
    />
  );
}
