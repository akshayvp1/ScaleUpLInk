import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import eventService from "../../../services/event/eventService";
import { getErrorMessage } from "../../../lib/apiError";
import { EVENT_LOADERS, toEventProps, type EventProps, type EventTab } from "./eventProps";

/** Tab state, event loading and the ?eventId= deep link for the events page. */
export function useEventGallery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<EventTab>("upcoming");
  const [events, setEvents] = useState<EventProps[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventProps | null>(null);
  const requestIdRef = useRef(0);

  const load = useCallback(async (tab: EventTab) => {
    // Ignore responses from a tab the user has already switched away from.
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);
    try {
      const raw = await EVENT_LOADERS[tab]();
      if (requestId === requestIdRef.current) setEvents(raw.map(toEventProps));
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setEvents([]);
      setError(getErrorMessage(err, "Couldn't load events."));
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(activeTab);
  }, [activeTab, load]);

  const openEvent = useCallback(
    async (id: string) => {
      const cached = events.find((event) => event.id === id) ?? null;
      try {
        setSelectedEvent(toEventProps(await eventService.getEventById(id)));
      } catch (err) {
        if (cached) setSelectedEvent(cached);
        else toast.error(getErrorMessage(err, "This event is no longer available."));
      }
    },
    [events],
  );

  // Deep links: /events?eventId=...
  const deepLinkEventId = searchParams.get("eventId");
  useEffect(() => {
    if (!deepLinkEventId) return;
    void openEvent(deepLinkEventId);
    const next = new URLSearchParams(searchParams);
    next.delete("eventId");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepLinkEventId]);

  return {
    activeTab,
    setActiveTab,
    events,
    isLoading,
    error,
    reload: () => void load(activeTab),
    openEvent,
    selectedEvent,
    closeEvent: () => setSelectedEvent(null),
  };
}
