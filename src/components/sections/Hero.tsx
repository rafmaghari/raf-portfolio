"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import Battlefield from "@/components/doomsday/Battlefield";
import ProfileControls from "@/components/ProfileControls";
import type { Extra, ExtraState } from "@/components/ProfileExtras";

const ProfilePortrait = dynamic(() => import("@/components/ProfilePortrait"), { ssr: false });
const glassesNames = ["Real glasses", "Sunglasses", "Round retro glasses", "Pixel glasses"];

export default function Hero({ seasonalScene }: { seasonalScene: ReactNode }) {
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [glasses, setGlasses] = useState(0);
  const [cap, setCap] = useState(false);
  const [family, setFamily] = useState(false);
  const [extras, setExtras] = useState<ExtraState>({headset: false, coffee: false, laptop: false, party: false, night: false, fireworks: false, cat: false, duck: false, balloons: false, snow: false, coat: false, roll: false, dvd: false});
  const toggleExtra = (key: Extra) => setExtras(current => ({...current, [key]: !current[key]}));

  return <section className="profile-hero" aria-labelledby="profile-title">
    <Battlefield />
    <svg className="doom-legacy-sun" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="21" fill="#dcaf6b" /><path d="M50 5v13M50 82v13M5 50h13M82 50h13M18 18l9 9M73 73l9 9M18 82l9-9M73 27l9-9" stroke="#dcaf6b" strokeWidth="4" strokeLinecap="round" /></svg>
    <div className="profile-hero-inner">
      {seasonalScene}
      <div className="doom-legacy-stage"><div className="doom-legacy-portrait" role="img" aria-label="Raf Maghari smiling" /></div>
      <div className="doom-hero-figure" aria-hidden="true"><span className="doom-hero-mask" /></div>
      <div className="profile-identity">
        <div className="profile-intro">
          <p><span className="everyday-greeting">Hi, I&apos;m</span><span className="christmas-greeting">Merry Christmas! I&apos;m</span></p>
          <h1 id="profile-title">Raf Maghari<span>.</span></h1>
          <p className="profile-role">Developer, maker &amp; family man.</p>
          <p className="profile-copy"><span className="profile-copy-default">I build thoughtful digital things, with a little curiosity and a lot of coffee.</span><span className="doom-hero-copy">I build thoughtful digital things — even at the end of the world.</span></p>
          <a href="#about" className="profile-discover">More about me <span aria-hidden="true">↓</span></a>
        </div>
        <figure className="christmas-verse">
          <blockquote>“For unto you is born this day in the city of David a Saviour, which is Christ the Lord.”</blockquote>
          <figcaption>Luke 2:11</figcaption>
        </figure>
        <ProfileControls
          open={inventoryOpen} onOpenChange={setInventoryOpen}
          preview={inventoryOpen ? <ProfilePortrait glasses={glasses} cap={cap} family={family} extras={extras} /> : null}
          glasses={glasses} glassesName={glassesNames[glasses]} cap={cap} family={family} extras={extras}
          onGlasses={() => setGlasses(current => (current + 1) % 4)}
          onCap={() => setCap(current => !current)} onFamily={() => setFamily(current => !current)} onExtra={toggleExtra}
        />
      </div>
    </div>
  </section>;
}
