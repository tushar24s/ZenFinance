export async function apiRequest<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(input, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unable to reach server";
    throw new Error(`Network error: ${reason}`);
  }

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const body =
      contentType.includes("application/json")
        ? await response.json().catch(() => ({}))
        : { error: await response.text().catch(() => "") };
    throw new Error(
      typeof body.error === "string" && body.error.trim() ? body.error : `Request failed (${response.status})`,
    );
  }

  return (await response.json().catch(() => ({}))) as T;
}
