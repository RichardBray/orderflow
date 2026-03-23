import { useState, useEffect, useRef } from 'react';

export interface SSEEvent {
  type: string;
  data: any;
  timestamp: string;
}

export function useSSE(maxEvents = 100) {
  const [events, setEvents] = useState<SSEEvent[]>([]);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource('/api/events');
    esRef.current = es;

    const handle = (type: string) => (e: MessageEvent) => {
      const data = JSON.parse(e.data);
      setEvents((prev) => [
        { type, data, timestamp: new Date().toISOString() },
        ...prev,
      ].slice(0, maxEvents));
    };

    es.addEventListener('scenario_progress', handle('scenario_progress'));
    es.addEventListener('order_event', handle('order_event'));

    return () => es.close();
  }, [maxEvents]);

  return events;
}
