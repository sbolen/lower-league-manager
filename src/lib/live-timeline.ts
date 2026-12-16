export type TimelineEventType = "goal" | "yellow_card" | "red_card";

export interface TimelineEventInput {
  id: number;
  minute: number;
  stoppageMinute: number;
  teamId: number;
  teamName: string;
  eventType: TimelineEventType;
  playerName: string | null;
  assistName: string | null;
}

export interface TimelineEventItem {
  kind: "event";
  id: number;
  side: "home" | "away";
  icon: TimelineEventType;
  minute: number;
  stoppageMinute: number;
  primary: string;
  secondary: string | null;
}

export interface TimelineDividerItem {
  kind: "divider";
  label: string;
}

export type TimelineItem = TimelineEventItem | TimelineDividerItem;

export const GOAL_ICON_SVG =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.2l4.2 3-1.6 5h-5.2l-1.6-5 4.2-3z"/><path d="M12 3v4.2M4.1 9.7l3.7 1.1M19.9 9.7l-3.7 1.1M7.2 19l2.2-3.8M16.8 19l-2.2-3.8"/></svg>';

/**
 * Build a Fotmob-style timeline: newest events first, home events on the left,
 * away events on the right, running score on goals, and a half-time divider
 * between second-half and first-half events.
 */
export function buildEventTimeline(
  events: TimelineEventInput[],
  homeTeamId: number,
  awayTeamId: number,
): TimelineItem[] {
  const sorted = [...events].sort(
    (left, right) =>
      left.minute - right.minute ||
      left.stoppageMinute - right.stoppageMinute ||
      left.id - right.id,
  );

  let homeScore = 0;
  let awayScore = 0;
  let halfHome = 0;
  let halfAway = 0;

  const annotated: TimelineEventItem[] = sorted.map((event) => {
    const side: "home" | "away" = event.teamId === awayTeamId ? "away" : "home";
    let scoreAfter: string | null = null;
    if (event.eventType === "goal") {
      if (side === "home") {
        homeScore += 1;
        if (event.minute <= 45) {
          halfHome += 1;
        }
      } else {
        awayScore += 1;
        if (event.minute <= 45) {
          halfAway += 1;
        }
      }
      scoreAfter = `${homeScore} - ${awayScore}`;
    }

    let primary: string;
    let secondary: string | null = null;
    if (event.eventType === "goal") {
      primary = `${event.playerName ?? event.teamName}${scoreAfter ? ` (${scoreAfter})` : ""}`;
      secondary = event.assistName ? `assist by ${event.assistName}` : null;
    } else {
      primary = event.playerName ?? event.teamName;
      secondary = event.eventType === "yellow_card" ? "Yellow card" : "Red card";
    }

    return {
      kind: "event",
      id: event.id,
      side,
      icon: event.eventType,
      minute: event.minute,
      stoppageMinute: event.stoppageMinute,
      primary,
      secondary,
    };
  });

  const secondHalf = annotated.filter((event) => event.minute > 45).reverse();
  const firstHalf = annotated.filter((event) => event.minute <= 45).reverse();
  const items: TimelineItem[] = [...secondHalf];

  if (secondHalf.length > 0) {
    items.push({ kind: "divider", label: `HT ${halfHome} - ${halfAway}` });
  }
  items.push(...firstHalf);
  return items;
}
