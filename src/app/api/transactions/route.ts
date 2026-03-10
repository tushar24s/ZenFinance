import { NextRequest, NextResponse } from "next/server";

import {
  createTransaction,
  listTransactions,
} from "@/lib/server/data-service";
import { resolveRequestUserId } from "@/lib/server/request-user";
import { toNumber } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const userId = await resolveRequestUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") ?? undefined;
    const category = searchParams.get("category") ?? undefined;
    const type = searchParams.get("type") as "income" | "expense" | "all" | null;

    const items = await listTransactions(
      {
        search,
        category,
        type: type ?? "all",
      },
      userId,
    );

    return NextResponse.json({ items, total: items.length });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load transactions" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await resolveRequestUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    const amount = toNumber(body.amount);
    const date = typeof body.date === "string" ? body.date : "";
    const type = body.type === "income" ? "income" : "expense";
    const description = typeof body.description === "string" ? body.description.trim() : "";

    if (!amount || !date || !description) {
      return NextResponse.json(
        { error: "amount, date, and description are required" },
        { status: 400 },
      );
    }

    const transaction = await createTransaction(
      {
        amount,
        category: typeof body.category === "string" ? body.category : "Auto",
        date,
        type,
        description,
        note: typeof body.note === "string" ? body.note : undefined,
        is_recurring: Boolean(body.is_recurring),
        recurring_interval: body.recurring_interval === "monthly" ? "monthly" : "none",
      },
      userId,
    );

    return NextResponse.json(transaction, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create transaction" },
      { status: 500 },
    );
  }
}
