"use client";

import { type CSSProperties } from "react";
import { useInView } from "react-intersection-observer";

type Character = "loki" | "shuri" | "thor" | "the-thing" | "invisible-woman" | "namor";

/** An in-flow, non-interactive lane with one scroll-triggered performance. */
export default function Cameo({ character }: { character: Character }) {
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.25, fallbackInView: true });
  return <span
    ref={ref}
    aria-hidden="true"
    data-doom-cameo={character}
    data-seen={inView ? "" : undefined}
    style={{ "--cameo-svg": `url(/doomsday/cameos/${character}.svg)` } as CSSProperties}
  ><span className="doom-cameo-art" /></span>;
}
