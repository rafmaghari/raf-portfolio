"use client";

import { useEffect, useRef } from "react";

export default function Battlefield() {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hero = scene.current?.closest<HTMLElement>(".profile-hero");
    if (!hero || !("IntersectionObserver" in window)) return;
    let inView = false;
    const sync = () => hero.toggleAttribute("data-battlefield-active", inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .06;
      sync();
    }, { threshold: .06 });
    observer.observe(hero);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      hero.removeAttribute("data-battlefield-active");
    };
  }, []);

  return <div ref={scene} className="battlefield" aria-hidden="true">
    <div className="battlefield-sky" />
    <div className="battlefield-storm-light" />
    <div className="battlefield-ridges" />
    <div className="battlefield-haze" />
    <div className="battlefield-ground" />
    <svg className="battlefield-embers" viewBox="0 0 1000 240" preserveAspectRatio="none">
      <g fill="#fed192">
        <circle cx="127" cy="153" r="1"/><circle cx="167" cy="201" r="1.75"/><circle cx="269" cy="165" r="1.25"/>
        <circle cx="398" cy="178" r="1"/><circle cx="646" cy="148" r="1.3"/><circle cx="801" cy="137" r="1"/><circle cx="887" cy="157" r="1.65"/>
      </g>
      <g fill="#edab6f">
        <circle cx="66" cy="176" r=".7"/><circle cx="214" cy="155" r=".85"/><circle cx="277" cy="191" r="1"/>
        <circle cx="463" cy="205" r="1"/><circle cx="585" cy="121" r="1"/><circle cx="711" cy="185" r="1.25"/><circle cx="835" cy="192" r="1"/><circle cx="943" cy="166" r=".7"/>
      </g>
    </svg>
  </div>;
}
