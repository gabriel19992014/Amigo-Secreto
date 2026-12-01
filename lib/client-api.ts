export type Account = {
  id: number;
  email: string;
  displayName: string;
};

export type EventSummary = {
  id: number;
  name: string;
  inviteCode: string;
  drawnAt: string | null;
  isOwner: boolean;
  participantCount: number;
};

export type EventDetails = Omit<EventSummary, "participantCount"> & {
  giftBudget: number | null;
  giftOptions: string | null;
  participants: {
    displayName: string;
    isYou: boolean;
    confirmed: boolean;
  }[];
  assignment: { displayName: string } | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function apiRequest<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error("O servidor retornou uma resposta inválida.");
  }

  if (!response.ok) {
    const message =
      isRecord(data) && typeof data.error === "string"
        ? data.error
        : "Algo deu errado. Tente novamente.";
    throw new Error(message);
  }

  return data as T;
}

export async function getEventDetails(
  eventId: number,
  signal?: AbortSignal,
): Promise<EventDetails> {
  const response = await apiRequest<{
    event: Omit<EventDetails, "participants" | "assignment">;
    participants: EventDetails["participants"];
    assignment: EventDetails["assignment"];
  }>(`/api/events/${eventId}`, { signal });

  return {
    ...response.event,
    participants: response.participants,
    assignment: response.assignment,
  };
}
