import type { NextRequest } from "next/server";
import { createDummySession } from "@/lib/session-utils";
import {
  getChatsByUserId,
  deleteAllChatsByUserId,
} from "@/lib/in-memory-store";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const limit = Math.min(
    Math.max(Number.parseInt(searchParams.get("limit") || "10", 10), 1),
    50
  );
  const startingAfter = searchParams.get("starting_after");
  const endingBefore = searchParams.get("ending_before");

  if (startingAfter && endingBefore) {
    return Response.json(
      { error: "Only one of starting_after or ending_before can be provided." },
      { status: 400 }
    );
  }

  const session = createDummySession();

  const chats = await getChatsByUserId({
    endingBefore,
    id: session.user.id,
    limit,
    startingAfter,
  });

  return Response.json(chats);
}

export async function DELETE() {
  const session = createDummySession();
  const result = await deleteAllChatsByUserId({ userId: session.user.id });
  return Response.json(result, { status: 200 });
}