import { listInterviews } from "@/src/services/firestore/interviews";
import { requireAdminPageSession } from "@/lib/auth/session";
import InterviewsClient from "./InterviewsClient";

export default async function AdminResidentInterviewsPage() {
  await requireAdminPageSession();

  const interviews = (await listInterviews()) as unknown as Parameters<typeof InterviewsClient>[0]["interviews"];
  return <InterviewsClient interviews={interviews} />;
}
