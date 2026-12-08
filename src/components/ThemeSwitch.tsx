"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { SunIcon, MoonIcon } from "@heroicons/react/24/outline";
import { useTheme } from "next-themes";

const themes = [
  { value: "light", label: "Light theme", Icon: SunIcon },
  { value: "dark", label: "Dark theme", Icon: MoonIcon },
] as const;

export type BaseTheme = (typeof themes)[number]["value"];

export default function ThemeSwitch({ onChoose, style }: { onChoose: (theme: BaseTheme) => void; style?: CSSProperties }) {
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
  </div>;
}
