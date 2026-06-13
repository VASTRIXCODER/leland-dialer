import React from "react";

export type IconName =
  | "grid" | "phone" | "phoneOff" | "users" | "calendar" | "list" | "book" | "gear"
  | "sun" | "bolt" | "plus" | "search" | "upload" | "download" | "x" | "check"
  | "chevDown" | "chevRight" | "play" | "stop" | "skip" | "clock" | "mapPin"
  | "shield" | "alert" | "sparkle" | "arrowRight" | "refresh" | "trash" | "copy"
  | "edit" | "mic" | "volume" | "volumeOff" | "dollar" | "home" | "ban" | "star"
  | "user" | "message" | "filter" | "fileText" | "headset" | "leaf" | "wave";

const PATHS: Record<IconName, React.ReactNode> = {
  grid: <><rect x="3" y="3" width="7.5" height="7.5" rx="1.8" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8" /></>,
  phone: <path d="M5.5 3h3l1.7 4.2-2.1 1.7a13.5 13.5 0 0 0 6 6l1.7-2.1L20 14.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 3.5 5.2 2 2 0 0 1 5.5 3z" />,
  phoneOff: <><path d="M5.5 3h3l1.7 4.2-2.1 1.7c.6 1.3 1.5 2.6 2.6 3.7M14.6 15.4l1.2-1.2 4.2 1.7v3a2 2 0 0 1-2.2 2 16.4 16.4 0 0 1-9.6-4.1" /><path d="M4 20 20 4" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M3.5 20c.5-3.5 2.8-5.5 5.5-5.5s5 2 5.5 5.5" /><path d="M15.5 5a3.5 3.5 0 0 1 0 6.3M17.5 14.8c1.8.8 3 2.6 3.2 5.2" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2.5" /><path d="M3.5 10h17M8 2.8V7M16 2.8V7" /></>,
  list: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none" /><circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none" /></>,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z" /><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" /></>,
  gear: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9M18.5 18.5l-1.9-1.9M7.4 7.4 5.5 5.5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5V5M12 19v2.5M21.5 12H19M5 12H2.5M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8M18.7 18.7l-1.8-1.8M7.1 7.1 5.3 5.3" /></>,
  bolt: <path d="M13 2.5 4.5 13.5H11l-1 8L18.5 10H12z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.4-4.4" /></>,
  upload: <path d="M12 16V4m0 0L7 9m5-5 5 5M4 20h16" />,
  download: <path d="M12 4v12m0 0 5-5m-5 5-5-5M4 20h16" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m4.5 12.5 5 5L19.5 6.5" />,
  chevDown: <path d="m6 9 6 6 6-6" />,
  chevRight: <path d="m9 6 6 6-6 6" />,
  play: <path d="M7 5.2v13.6L19 12z" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  skip: <path d="M5 5.2v13.6L15 12zM18.5 5v14" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5.2l3.4 2" /></>,
  mapPin: <><path d="M12 21.5S5 14.8 5 9.8a7 7 0 0 1 14 0c0 5-7 11.7-7 11.7z" /><circle cx="12" cy="9.8" r="2.6" /></>,
  shield: <path d="M12 2.8 4.5 5.5v6c0 5 3.2 8 7.5 9.7 4.3-1.7 7.5-4.7 7.5-9.7v-6z" />,
  alert: <><path d="M12 3 1.8 20.2h20.4z" /><path d="M12 9.5v5M12 17.6v.4" /></>,
  sparkle: <path d="M12 3.5 14 9.5l6 2-6 2-2 6-2-6-6-2 6-2zM19 3l.7 2L21.7 5.7l-2 .7L19 8.4l-.7-2-2-.7 2-.7z" />,
  arrowRight: <path d="M4 12h16m0 0-6-6m6 6-6 6" />,
  refresh: <path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3M4.5 4.5V8H8M19.5 19.5V16H16" />,
  trash: <path d="M4.5 6.5h15M9.5 6V4.5A1.5 1.5 0 0 1 11 3h2a1.5 1.5 0 0 1 1.5 1.5V6M6.5 6.5l.8 13A1.8 1.8 0 0 0 9.1 21h5.8a1.8 1.8 0 0 0 1.8-1.5l.8-13M10 10.5v6M14 10.5v6" />,
  copy: <><rect x="9" y="9" width="11.5" height="11.5" rx="2" /><path d="M5.5 14.5h-1a1.5 1.5 0 0 1-1.5-1.5V5a2 2 0 0 1 2-2h8a1.5 1.5 0 0 1 1.5 1.5v1" /></>,
  edit: <path d="m4 20 .9-3.8L16.6 4.5a1.8 1.8 0 0 1 2.6 0l.3.3a1.8 1.8 0 0 1 0 2.6L7.8 19.1zM14.5 6.5l3 3" />,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>,
  volume: <><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></>,
  volumeOff: <><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" /><path d="m16 9.5 5 5m0-5-5 5" /></>,
  dollar: <><path d="M12 3v18" /><path d="M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 1.4 2.6 4.5 3.2 4.8 1.6 4.8 3.4-2.1 3.2-4.8 3.2-4.7-1.4-4.7-3.1" /></>,
  home: <path d="m3.5 11 8.5-7.5L20.5 11M5.5 9.5V20h13V9.5M10 20v-5.5h4V20" />,
  ban: <><circle cx="12" cy="12" r="8.5" /><path d="M6 6l12 12" /></>,
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21c.7-4 3.7-6.3 7.5-6.3s6.8 2.3 7.5 6.3" /></>,
  message: <path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.5-5.4A8.5 8.5 0 1 1 21 12z" />,
  filter: <path d="M3.5 5h17l-6.5 8v5.5l-4 2.5v-8z" />,
  fileText: <><path d="M6 2.8h8l4.5 4.5V21H6z" /><path d="M14 3v4.5h4.5M9 12h6M9 16h6" /></>,
  headset: <><path d="M4.5 14v-2.5a7.5 7.5 0 0 1 15 0V14" /><rect x="3" y="13" width="4" height="6.5" rx="1.8" /><rect x="17" y="13" width="4" height="6.5" rx="1.8" /><path d="M19.5 19.5c0 1.7-2 2.5-5 2.5" /></>,
  leaf: <path d="M5 19c0-8 4-13 14-14-1 10-6 14-14 14zm0 0c2-5 5-8 9-10" />,
  wave: <path d="M3 12h2.5M8 7v10M12 4v16M16 8v8M20 11v2" />,
};

export function Icon({
  name, size = 18, strokeWidth = 1.8, className,
}: { name: IconName; size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden
    >
      {PATHS[name]}
    </svg>
  );
}
