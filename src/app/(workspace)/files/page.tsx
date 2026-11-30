import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/placeholder-page";

export const metadata: Metadata = { title: "File Manager · Your Deadlines" };

export default function FileManagerPage() {
  return (
    <PlaceholderPage
      title="File Manager"
      description="Google Drive links organized by course and category."
    />
  );
}
