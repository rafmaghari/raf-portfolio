"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";
import { DoomsdayPlayback } from "./doomsday-playback";

export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}><DoomsdayPlayback>{children}</DoomsdayPlayback></NextThemesProvider>;
}
