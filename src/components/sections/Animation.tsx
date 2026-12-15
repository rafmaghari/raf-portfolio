"use client";

import { useRef } from "react";
import config from "@/config.json";
import AnimationCard from "./AnimationCard";

export default function Animation() {
  const watching = useRef<HTMLVideoElement>(null);
  const { title, films } = config.animation;
  if (!films.length) return null;

  return (
    <section id="animation" aria-labelledby="animation-heading" className="border-b border-zinc-200/80 py-14 dark:border-zinc-800/80 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h2 id="animation-heading" className="heading-secondary mb-8 text-center">{title}</h2>
        <div className="mx-auto grid max-w-[18rem] gap-x-6 gap-y-10 sm:max-w-[40rem] sm:grid-cols-2 lg:gap-x-8">
          {films.map(film => (
            <AnimationCard key={film.slug} film={film} onWatch={video => {
              if (watching.current !== video) watching.current?.pause();
              watching.current = video;
            }} />
          ))}
        </div>
      </div>
    </section>
  );
}
