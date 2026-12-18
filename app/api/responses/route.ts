import { NextResponse } from "next/server";
import { createResponse } from "@/src/services/firestore/responses";
import { listQuestions } from "@/src/services/firestore/questions";
import { z } from "zod";

const responseSchema = z.object({
  answers: z.record(z.string(), z.number().int()),
  privacyAccepted: z.literal(true),
});

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS_PER_WINDOW = 15;
const submissionTimesByIp = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const forwardedIp = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  return (
    forwardedIp ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

function isRateLimited(ip: string, now = Date.now()): boolean {
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  for (const [storedIp, timestamps] of submissionTimesByIp) {
    const recentTimestamps = timestamps.filter(
      (timestamp) => timestamp > windowStart,
    );
    if (recentTimestamps.length === 0) {
      submissionTimesByIp.delete(storedIp);
    } else {
      submissionTimesByIp.set(storedIp, recentTimestamps);
    }
  }

  const timestamps = submissionTimesByIp.get(ip) ?? [];
  if (timestamps.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    return true;
  }

  timestamps.push(now);
  submissionTimesByIp.set(ip, timestamps);
  return false;
}

export async function POST(request: Request) {
  if (isRateLimited(getClientIp(request))) {
    return NextResponse.json(
      {
        error:
          "Trop de soumissions récentes. Veuillez réessayer dans quelques minutes.",
      },
      { status: 429 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Le contenu envoyé doit être un objet JSON valide." },
      { status: 400 },
    );
  }

  const parsed = responseSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Les réponses sont invalides ou le consentement à leur enregistrement manque.",
      },
      { status: 400 },
    );
  }

  try {
    const questions = await listQuestions();
    const activeQuestions = new Map(
      questions.filter((question) => question.active).map((question) => [question.id, question]),
    );
    for (const [questionId, answer] of Object.entries(parsed.data.answers)) {
      const question = activeQuestions.get(questionId);
      if (!question || answer < question.scaleMin || answer > question.scaleMax) {
        return NextResponse.json(
          {
            error:
              "Une réponse est invalide. Vérifiez les questions et les valeurs choisies.",
          },
          { status: 400 },
        );
      }
    }
    if (Object.keys(parsed.data.answers).length === 0) {
      return NextResponse.json(
        { error: "Veuillez répondre à au moins une question." },
        { status: 400 },
      );
    }

    const id = crypto.randomUUID();
    const response = await createResponse({
      id,
      answers: parsed.data.answers,
      completed: true,
    });

    return NextResponse.json({ responseId: response.id }, { status: 201 });
  } catch (error) {
    console.error("Impossible d’enregistrer les réponses.", error);
    return NextResponse.json(
      {
        error:
          "Une erreur est survenue lors de l'enregistrement de vos réponses.",
      },
      { status: 500 },
    );
  }
}
