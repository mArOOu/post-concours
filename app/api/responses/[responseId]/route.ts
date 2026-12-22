import { NextResponse } from "next/server";
import { deleteResponse } from "@/src/services/firestore/responses";

const RESPONSE_ID_PATTERN = /^[A-Za-z0-9_-]+$/;

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ responseId: string }> },
) {
  const { responseId } = await context.params;
  const id = responseId.trim();

  if (!id || id.length > 128 || !RESPONSE_ID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Identifiant de réponse invalide." },
      { status: 400 },
    );
  }

  try {
    const deleted = await deleteResponse(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Réponse introuvable." },
        { status: 404 },
      );
    }
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to delete response.", error);
    return NextResponse.json(
      { error: "Impossible de supprimer vos réponses pour le moment." },
      { status: 500 },
    );
  }
}
