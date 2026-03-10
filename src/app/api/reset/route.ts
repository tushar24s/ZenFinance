import { NextResponse } from "next/server";

import { resetAllFinanceData } from "@/lib/server/data-service";
import { resolveRequestUserId } from "@/lib/server/request-user";

export async function DELETE() {
  const userId = await resolveRequestUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const success = await resetAllFinanceData(userId);

  if (!success) {
    return NextResponse.json({ error: "Unable to reset finance data" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
