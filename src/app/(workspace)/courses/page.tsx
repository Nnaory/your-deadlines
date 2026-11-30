import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/placeholder-page";

export const metadata: Metadata = { title: "Courses · Your Deadlines" };

export default function CoursesPage() {
  return (
    <PlaceholderPage
      title="Courses"
      description="The courses in this semester with their code and SKS."
    />
  );
}
