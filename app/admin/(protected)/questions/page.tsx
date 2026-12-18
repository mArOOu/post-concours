import { listQuestions } from "@/src/services/firestore/questions";
import { requireAdminPageSession } from "@/lib/auth/session";
import { QuestionsClient } from "./QuestionsClient";

export default async function AdminQuestionsPage() {
  await requireAdminPageSession();

  const questions = (await listQuestions()) as unknown as Parameters<typeof QuestionsClient>[0]["questions"];
  return <QuestionsClient questions={questions} />;
}
