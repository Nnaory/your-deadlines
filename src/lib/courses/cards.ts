import type { Course } from "@/lib/data/courses";
import type { FileLink } from "@/lib/data/files";
import type { Meeting } from "@/lib/data/meetings";
import { courseProgress, type CourseProgress } from "./progress";

/** A course with the numbers shown on course cards and tiles. `strip` is the attendance of each meeting, by number. */
export type CourseCard = Course & { progress: CourseProgress; fileCount: number; strip: Meeting["attendance"][] };

export function buildCourseCards(courses: Course[], meetings: Meeting[], files: FileLink[]): CourseCard[] {
  return courses.map((course) => ({
    ...course,
    progress: courseProgress(
      meetings.filter((meeting) => meeting.course_id === course.id),
      files.filter((file) => file.course_id === course.id),
    ),
    fileCount: files.filter((file) => file.course_id === course.id).length,
    strip: meetings
      .filter((meeting) => meeting.course_id === course.id)
      .sort((a, b) => a.number - b.number)
      .map((meeting) => meeting.attendance),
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
