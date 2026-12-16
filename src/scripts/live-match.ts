interface LiveEvent {
  id: number;
  minute: number;
  stoppageMinute: number;
  teamName: string;
  eventType: "goal" | "yellow_card" | "red_card";
  playerName: string | null;
  assistName: string | null;
}

interface LiveSnapshot {
  status: "scheduled" | "live" | "completed" | "postponed" | "cancelled";
  homeScore: number | null;
  awayScore: number | null;
  updatedAt: string;
  events: LiveEvent[];
}

const statusLabels: Record<LiveSnapshot["status"], string> = {
  scheduled: "Scheduled",
  live: "Live",
  completed: "Full time",
  postponed: "Postponed",
  cancelled: "Cancelled",
};

function eventLabel(event: LiveEvent): string {
  if (event.eventType === "goal") {
    return event.playerName ? "Goal" : "Team goal";
  }
  if (event.eventType === "yellow_card") {
    return event.playerName ? "Yellow card" : "Team yellow card";
  }
  return event.playerName ? "Red card" : "Team red card";
}

function renderTimeline(timeline: HTMLElement, events: LiveEvent[]): void {
  timeline.replaceChildren();
  if (events.length === 0) {
    const empty = document.createElement("li");
    empty.className = "hint";
    empty.textContent = "No events recorded yet.";
    timeline.appendChild(empty);
    return;
  }
  for (const event of events) {
    const item = document.createElement("li");
    item.className = "timeline-event";

    const minute = document.createElement("span");
    minute.className = "timeline-minute";
    minute.textContent = `${event.minute}${event.stoppageMinute > 0 ? `+${event.stoppageMinute}` : ""}'`;

    const body = document.createElement("span");
    body.className = "timeline-body";
    const title = document.createElement("strong");
    title.textContent = eventLabel(event);
    body.appendChild(title);

    const detail = document.createElement("span");
    const player = event.playerName ? ` · ${event.playerName}` : "";
    const assist = event.assistName ? ` (assist: ${event.assistName})` : "";
    detail.textContent = ` — ${event.teamName}${player}${assist}`;
    body.appendChild(detail);

    item.appendChild(minute);
    item.appendChild(body);
    timeline.appendChild(item);
  }
}

const root = document.querySelector<HTMLElement>("[data-live-match]");
if (root) {
  const matchId = root.dataset.matchId ?? "";
  const scoreElement = root.querySelector<HTMLElement>("[data-live-score]");
  const statusElement = root.querySelector<HTMLElement>("[data-live-status]");
  const timelineElement = root.querySelector<HTMLElement>("[data-live-timeline]");
  const updatedElement = root.querySelector<HTMLElement>("[data-live-updated]");
  let lastVersion = "";
  let timer: number | undefined;

  const refresh = async () => {
    try {
      const response = await fetch(`/api/public/matches/${matchId}/live`, {
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      if (!response.ok) {
        return;
      }
      const snapshot = (await response.json()) as LiveSnapshot;
      const version = `${snapshot.status}|${snapshot.homeScore}|${snapshot.awayScore}|${snapshot.updatedAt}|${snapshot.events.map((event) => `${event.id}:${event.minute}:${event.stoppageMinute}`).join(",")}`;
      if (version === lastVersion) {
        return;
      }
      lastVersion = version;

      if (scoreElement) {
        scoreElement.textContent =
          snapshot.homeScore === null || snapshot.awayScore === null
            ? "–"
            : `${snapshot.homeScore}–${snapshot.awayScore}`;
      }
      if (statusElement) {
        statusElement.textContent = statusLabels[snapshot.status] ?? snapshot.status;
        statusElement.classList.toggle("badge-accent", snapshot.status === "live");
      }
      if (timelineElement) {
        renderTimeline(timelineElement, snapshot.events);
      }
      if (updatedElement) {
        updatedElement.textContent = `Updated ${new Date(snapshot.updatedAt).toLocaleTimeString(
          [],
          {
            hour: "2-digit",
            minute: "2-digit",
          },
        )} · refreshes automatically every 12 seconds`;
      }
      if (snapshot.status === "completed" || snapshot.status === "cancelled") {
        if (timer !== undefined) {
          window.clearInterval(timer);
          timer = undefined;
        }
      }
    } catch {
      // Keep the current view; the next poll will retry.
    }
  };

  timer = window.setInterval(refresh, 12_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void refresh();
    }
  });
}
