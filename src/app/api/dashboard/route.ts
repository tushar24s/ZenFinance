import { NextResponse } from "next/server";

import { getDashboardMetrics } from "@/lib/server/data-service";
import { resolveRequestUserId } from "@/lib/server/request-user";

export async function GET() {
  const userId = await resolveRequestUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await getDashboardMetrics(userId);
  return NextResponse.json(data);
}
