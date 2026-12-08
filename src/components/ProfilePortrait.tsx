"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { usePortraitMotion } from "@/components/usePortraitMotion";
import StageExtras from "@/components/StageExtras";
import { NightSky, PortraitExtras, type ExtraState } from "@/components/ProfileExtras";

const glassesNames = ["Real glasses", "Sunglasses", "Round retro glasses", "Pixel glasses"];

function Glasses({ style }: { style: number }) {
  if (style === 3) return <svg viewBox="0 0 440 130" aria-hidden="true" className="profile-glasses"><path fill="#171717" d="M0 20h180v20h80V20h180v43h-20v26h-20v20H280V89h-20V60h-80v29h-20v20H40V89H20V63H0z"/><path fill="#fff" d="M63 30h36v10H63zm36 10h36v10H99zm221-10h36v10h-36zm36 10h36v10h-36z"/></svg>;
  if (style === 2) return <svg viewBox="0 0 440 130" aria-hidden="true" className="profile-glasses"><g fill="#8b4c30" fillOpacity=".12" stroke="#613a28" strokeWidth="10"><circle cx="102" cy="65" r="55"/><circle cx="338" cy="65" r="55"/><path fill="none" d="M157 60q63-35 126 0M45 54L0 42m395 12 45-12"/></g></svg>;
  return <svg viewBox="0 0 440 130" aria-hidden="true" className="profile-glasses"><path fill="#202628" stroke="#101719" strokeWidth="8" d="M8 26q80-15 165 0l14 17h66l14-17q85-15 165 0l-12 57q-6 31-43 32h-60q-39 0-47-36l-6-18h-48l-6 18q-8 36-47 36H60Q23 112 17 81z"/><path d="M48 42h82m176 0h82" stroke="#a5c7c4" strokeOpacity=".55" strokeWidth="5"/></svg>;
}

export default function ProfilePortrait({ glasses, cap, family, extras }: { glasses: number; cap: boolean; family: boolean; extras: ExtraState }) {
  const reduced = useReducedMotion();
  const portrait = useRef<HTMLDivElement>(null);
  usePortraitMotion(portrait, extras.roll, extras.dvd, reduced);
  const transition = reduced ? { duration: 0 } : { type: "spring" as const, duration: .5, bounce: .2 };
  return <div className={`profile-stage${family ? " is-family" : ""}`}>
    <NightSky enabled={extras.night} />
    <AnimatePresence>{family && <motion.div data-testid="family-backdrop" className="family-backdrop" initial={{opacity: 0, scale: reduced ? 1 : .97}} animate={{opacity: .24, scale: 1}} exit={{opacity: 0}} transition={reduced ? {duration: 0} : {duration: .5, delay: .25}}><Image src="/profile/family.webp" alt="" fill sizes="300px" /></motion.div>}</AnimatePresence>
    <AnimatePresence>{family && ["abey", "piyang", "sigi-boy"].map((name, index) => <motion.div key={name} className={`family-person family-${name}`} initial={{ opacity: 0, scale: reduced ? 1 : .94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: reduced ? 1 : .96 }} transition={reduced ? { duration: 0 } : { duration: .35, delay: index * .08 }}><Image src={`/profile/${name}.webp`} alt="" fill sizes="140px" /></motion.div>)}</AnimatePresence>
    <StageExtras extras={extras} />
    <div ref={portrait} className="portrait" data-testid="portrait"><Image src="/profile/raf.webp" alt="Raf Maghari smiling" fill sizes="(max-width: 700px) 112px, 175px" />
      <PortraitExtras extras={extras} />
      <AnimatePresence mode="wait">{glasses !== 0 && <motion.div className="glasses-layer" key={glasses} data-testid="glasses-overlay" data-style={glassesNames[glasses]} initial={{ opacity: 0, y: !reduced && glasses === 3 ? -100 : 0 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition}><Glasses style={glasses}/></motion.div>}</AnimatePresence>
      <AnimatePresence>{cap && <motion.svg className="portrait-cap" data-testid="cap-overlay" viewBox="0 0 520 200" aria-hidden="true" initial={{opacity:0,y:reduced?0:-120}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduced?0:-30}} transition={transition}><path d="M63 153C70 69 143 14 262 14s182 51 192 139z" fill="#262626"/><path d="M63 153c118-23 267-23 391 0l45 20c9 6 1 17-10 17H43c-17 0-23-11-8-19z" fill="#171717"/><path d="M260 18v123" stroke="#a3a3a3" strokeWidth="3" opacity=".7"/><circle cx="260" cy="16" r="9" fill="#171717"/></motion.svg>}</AnimatePresence>
    </div>
  </div>;
}
