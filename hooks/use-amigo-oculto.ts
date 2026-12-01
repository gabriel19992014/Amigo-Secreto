"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  apiRequest,
  getEventDetails,
  type Account,
  type EventDetails,
  type EventSummary,
} from "@/lib/client-api";

type GroupAction = "create" | "join";

export function useAmigoOculto() {
  const [account, setAccount] = useState<Account | null>(null);
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [selected, setSelected] = useState<EventDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [eventName, setEventName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [giftBudget, setGiftBudget] = useState("");
  const [giftOptions, setGiftOptions] = useState("");
  const eventRequestId = useRef(0);
  const selectedEventId = selected?.id;

  const loadEvents = useCallback(async () => {
    const data = await apiRequest<{ events: EventSummary[] }>("/api/events");
    setEvents(data.events);
  }, []);

  const openEvent = useCallback(async (id: number) => {
    const requestId = ++eventRequestId.current;
    setError("");

    try {
      const event = await getEventDetails(id);
      if (requestId !== eventRequestId.current) return false;
      setSelected(event);
      return true;
    } catch (cause) {
      if (requestId === eventRequestId.current) {
        setError((cause as Error).message);
      }
      return false;
    }
  }, []);

  const closeEvent = useCallback(() => {
    eventRequestId.current++;
    setSelected(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const { account: current } = await apiRequest<{
          account: Account | null;
        }>("/api/auth");
        if (!active) return;
        setAccount(current);
        if (current) await loadEvents();
      } catch (cause) {
        if (active) setError((cause as Error).message);
      } finally {
        if (active) setLoading(false);
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, [loadEvents]);

  useEffect(() => {
    if (!selectedEventId) return;

    let active = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();

    const refresh = async () => {
      try {
        const event = await getEventDetails(selectedEventId, controller.signal);
        if (active) setSelected(event);
      } catch (cause) {
        if (active && !controller.signal.aborted) {
          const message = (cause as Error).message;
          if (message.includes("Grupo não encontrado")) {
            setSelected(null);
            setAccount(null);
            setEvents([]);
            setNotice("O sorteio terminou e todos os dados foram apagados.");
          } else {
            setError(message);
          }
        }
      } finally {
        if (active) timeout = setTimeout(refresh, 3000);
      }
    };

    timeout = setTimeout(refresh, 3000);
    return () => {
      active = false;
      if (timeout !== undefined) clearTimeout(timeout);
      controller.abort();
    };
  }, [selectedEventId]);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);

    try {
      const data = await apiRequest<{ account: Account }>("/api/auth", {
        method: "POST",
        body: JSON.stringify({
          displayName: form.get("displayName"),
        }),
      });
      setAccount(data.account);
      setNotice(`Que bom ter você por aqui, ${data.account.displayName}!`);
      await loadEvents();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submitGroup(
    event: FormEvent<HTMLFormElement>,
    action: GroupAction,
  ) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const data = await apiRequest<{ eventId: number; inviteCode?: string }>(
        "/api/events",
        {
          method: "POST",
          body: JSON.stringify(
            action === "create"
              ? {
                  action,
                  name: eventName,
                  giftBudget: Number(giftBudget.replace(",", ".")),
                  giftOptions,
                }
              : { action, inviteCode },
          ),
        },
      );
      setEventName("");
      setInviteCode("");
      setGiftBudget("");
      setGiftOptions("");
      await loadEvents();
      setNotice(
        data.inviteCode
          ? `Grupo criado! Seu código de convite é ${data.inviteCode}.`
          : "Você entrou no grupo. Boa sorte!",
      );
      await openEvent(data.eventId);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function drawNow() {
    if (!selected) return;
    setBusy(true);
    setError("");

    try {
      await apiRequest("/api/events", {
        method: "POST",
        body: JSON.stringify({ action: "draw", eventId: selected.id }),
      });
      await loadEvents();
      if (await openEvent(selected.id)) {
        setNotice("O sorteio aconteceu! Cada pessoa verá apenas o próprio resultado.");
      }
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmRules() {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest("/api/events", {
        method: "POST",
        body: JSON.stringify({ action: "confirm", eventId: selected.id }),
      });
      await openEvent(selected.id);
      setNotice("Confirmação registrada. Agora aguarde as demais pessoas.");
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError("");
    try {
      await apiRequest("/api/auth", { method: "DELETE" });
      eventRequestId.current++;
      setAccount(null);
      setEvents([]);
      setSelected(null);
      setNotice("");
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copyInviteCode() {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.inviteCode);
      setNotice("Código copiado! Envie para quem vai participar.");
    } catch {
      setError(`Não foi possível copiar. Anote o código: ${selected.inviteCode}`);
    }
  }

  return {
    account,
    busy,
    closeEvent,
    copyInviteCode,
    drawNow,
    error,
    events,
    eventName,
    inviteCode,
    giftBudget,
    giftOptions,
    loading,
    logout,
    notice,
    openEvent,
    selected,
    setError,
    setEventName,
    setInviteCode,
    setGiftBudget,
    setGiftOptions,
    confirmRules,
    submitAuth,
    submitGroup,
  };
}
