"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { SunIcon, MoonIcon } from "@heroicons/react/24/outline";
import { useTheme } from "next-themes";

const themes = [
  { value: "light", label: "Light theme", Icon: SunIcon },
  { value: "dark", label: "Dark theme", Icon: MoonIcon },
] as const;

export type BaseTheme = (typeof themes)[number]["value"];

type ThemeSwitchProps = {
  onChoose: (theme: BaseTheme) => void;
  onDoom?: (button: HTMLButtonElement) => void;
  style?: CSSProperties;
};

export default function ThemeSwitch({ onChoose, onDoom, style }: ThemeSwitchProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return <div role="group" aria-label="Site theme" className={`theme-switch${style ? " takeover-theme-switch" : ""}`} style={style}>
    {themes.map(({ value, label, Icon }) => <button
      key={value}
      type="button"
      className="theme-option"
      data-base-theme={value}
      aria-label={label}
      title={label}
      aria-pressed={mounted && resolvedTheme === value}
      onClick={() => onChoose(value)}
    ><Icon className="h-4 w-4" aria-hidden="true" /></button>)}
    <button
      type="button"
      className="theme-option theme-doom-start"
      aria-label="Start Doomsday"
      title="Start Doomsday"
      disabled={!onDoom}
      onClick={event => onDoom?.(event.currentTarget)}
    >
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.5 5.5 6 4 13l3.5 6 4.5 2.5 4.5-2.5 3.5-6-1.5-7L12 2.5Z" />
        <path d="m7 10 3.5.8m6.5-.8-3.5.8M9 16h6m-5 0v1.5m4-1.5v1.5" />
      </svg>
    </button>
  </div>;
}
