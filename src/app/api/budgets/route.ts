import { NextRequest, NextResponse } from "next/server";

import { createBudget, listBudgets } from "@/lib/server/data-service";
import { resolveRequestUserId } from "@/lib/server/request-user";
import { toNumber } from "@/lib/utils";

export async function GET() {
  const userId = await resolveRequestUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await listBudgets(userId);
  return NextResponse.json({ items, total: items.length });
}

export async function POST(request: NextRequest) {
  const userId = await resolveRequestUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  const category = typeof body.category === "string" ? body.category.trim() : "";
  const limitAmount = toNumber(body.limit_amount);

  if (!category || limitAmount <= 0) {
    return NextResponse.json(
      { error: "category and positive limit_amount are required" },
      { status: 400 },
    );
  }

  const budget = await createBudget(
    {
      category,
      limit_amount: limitAmount,
      period: "monthly",
    },
    userId,
  );

  return NextResponse.json(budget, { status: 201 });
}
