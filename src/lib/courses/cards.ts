import type { Course } from "@/lib/data/courses";
import type { FileLink } from "@/lib/data/files";
import type { Meeting } from "@/lib/data/meetings";
import { courseProgress, type CourseProgress } from "./progress";

/** A course with the numbers shown on course cards and tiles. */
export type CourseCard = Course & { progress: CourseProgress; fileCount: number };

export function buildCourseCards(courses: Course[], meetings: Meeting[], files: FileLink[]): CourseCard[] {
  return courses.map((course) => ({
    ...course,
    progress: courseProgress(
      meetings.filter((meeting) => meeting.course_id === course.id),
      files.filter((file) => file.course_id === course.id),
    ),
    fileCount: files.filter((file) => file.course_id === course.id).length,
  }));
}

/** Where the shortcuts of a course lead. */
export function courseLinks(courseId: string) {
  return {
    detail: `/courses/${courseId}`,
    attendance: `/attendance#course-${courseId}`,
    files: `/files/${courseId}`,
    schedule: `/schedule?course=${courseId}`,
  };
}
