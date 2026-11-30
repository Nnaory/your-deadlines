"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { saveActiveSemester } from "@/lib/data/semesters";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function switchSemester(semesterId: string) {
  const user = await requireUser();
  if (!UUID_PATTERN.test(semesterId)) {
    throw new Error("Invalid semester.");
  }
  await saveActiveSemester(user.id, semesterId);
  revalidatePath("/", "layout");
}
