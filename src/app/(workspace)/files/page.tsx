import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { listCourses } from "@/lib/data/courses";
import { listFiles } from "@/lib/data/files";
import { listMeetings } from "@/lib/data/meetings";
import { getActiveSemester } from "@/lib/data/semesters";
import { FileList } from "./file-list";

export const metadata: Metadata = { title: "Files · Your Deadlines" };

export default async function FilesPage() {
  // Without a semester the layout gate shows the empty state; render nothing here.
  const semester = await getActiveSemester();
  if (!semester) return null;
  const [courses, meetings, files] = await Promise.all([
    listCourses(semester.id),
    listMeetings(semester.id),
    listFiles(semester.id),
  ]);

  return (
    <>
      <PageHeader eyebrow={`Semester ${semester.number}`} title="Files" />
      <FileList semesterNumber={semester.number} courses={courses} meetings={meetings} files={files} />
    </>
  );
}
