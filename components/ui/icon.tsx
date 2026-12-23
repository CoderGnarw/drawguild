const paths = {
  check: "M4 12.5 9.5 18 20 6.5",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  back: "M20 12H5m6-6-6 6 6 6",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  undo: "M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3",
  redo: "m16 5 4 4-4 4m4-4H10a6 6 0 0 0 0 12h3",
  brush: "M4 20c4 0 6-1.5 6-4.5A3.5 3.5 0 0 0 6.500 12C4 12 4 16 4 20Zm5.500-6.500L19 4",
  eraser: "m4 15 9-10 7 6-8 9H8l-4-5Zm4.500-5 7 6",
  trash: "M5 7h14M10 7V4h4v3m-7 0 1 13h8l1-13",
  download: "M12 4v11m-5-5 5 5 5-5M5 20h14",
  eye: "M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6Zm9 2.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
  eyeOff: "M4 4l16 16M9.500 6.400A9.700 9.700 0 0 1 12 6c5.500 0 9 6 9 6a16 16 0 0 1-3 3.500M6.200 8.200A15.500 15.500 0 0 0 3 12s3.500 6 9 6c1 0 2-.2 2.900-.5",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.600 5.600 7 7m10 10 1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400",
  moon: "M20 14.500A8 8 0 0 1 9.500 4 8 8 0 1 0 20 14.500Z",
  play: "M8 5v14l11-7Z",
  plus: "M12 5v14M5 12h14",
  up: "m6 14 6-6 6 6",
  down: "m6 10 6 6 6-6",
  external: "M14 5h5v5m0-5-8 8M18 14v5H5V6h5",
  chat: "M4 5h16v11H10l-4 4v-4H4Z",
  save: "M5 4h11l3 3v13H5ZM8 4v5h7V4M8 20v-6h8v6",
  layers: "m12 4 9 5-9 5-9-5Zm-9 9.500 9 5 9-5",
  search: "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13Zm5 11.500L21 21",
} as const;
export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-5", label }: { name: IconName; className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={paths[name]} />
    </svg>
  );
}
