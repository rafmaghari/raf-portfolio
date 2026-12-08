"use client";

import { useLayoutEffect, useRef, type AnimationEvent, type CSSProperties, type RefObject } from "react";

type Point = [number, number];
const impact: Point = [52, 46];
const faults: Point[][] = [
  [[45, 39], [46, 33], [37, 28], [38, 18], [33, 12], [34, 0]],
  [[62, 39], [64, 33], [74, 32], [78, 25], [88, 24], [100, 12]],
  [[63, 50], [67, 57], [78, 59], [81, 67], [90, 70], [100, 82]],
  [[46, 58], [47, 65], [37, 74], [40, 81], [36, 88], [36, 100]],
  [[44, 45], [37, 40], [31, 45], [21, 37], [17, 42], [0, 39]],
];
const edges: Point[][] = [[[100, 0]], [], [[100, 100]], [[0, 100]], [[0, 0]]];
const drift = [
  ['8vw', '-45vh', '12deg'], ['37vw', '-8vh', '12deg'], ['25vw', '42vh', '14deg'],
  ['-13vw', '49vh', '-13deg'], ['-37vw', '-10vh', '-12deg'],
];
const shards = faults.map((fault, i) =>
  `polygon(${[impact, ...fault, ...edges[i], ...[...faults[(i + 1) % faults.length]].reverse()].map(([x, y]) => `${x}% ${y}%`).join(',')})`);
const forks = ['M45 39L38 35 36 32', 'M74 32L72 25 66 21', 'M78 59L84 56 87 57', 'M47 65L53 70 52 76', 'M31 45L27 51 21 53'];

function projectPage(root: HTMLElement) {
  const shell = root.firstElementChild;
  if (!shell) return [];
  const regions = [shell.querySelector('.site-header'), ...shell.querySelectorAll('main > div > *'), shell.querySelector('footer')];
  const visible = regions.flatMap(region => {
    if (!region) return [];
    const { top, left, width, bottom } = region.getBoundingClientRect();
    return top < window.innerHeight && bottom > 0 && width > 0 ? [{ region, top, left, width }] : [];
  });
  return visible.map(({ region, top, left, width }) => {
    const copy = region.cloneNode(true) as HTMLElement;
    // Keep ID references pointed at the live page (including inline SVG definitions).
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    copy.querySelectorAll('img[loading="lazy"]').forEach(image => { if (!(image as HTMLImageElement).complete) image.remove(); });
    copy.style.position = 'absolute';
    copy.style.top = `${top}px`;
    copy.style.left = `${left}px`;
    copy.style.width = `${width}px`;
    copy.style.margin = '0';
    return copy;
  });
}

export default function Takeover({ page, reduced, onFinish }: {
  page: RefObject<HTMLDivElement | null>;
  reduced: boolean;
  onFinish: () => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const pieces = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (reduced || !page.current || !pieces.current || !layer.current) return;
    const root = layer.current;
    const container = pieces.current;
    const livePage = page.current;
    const projections = projectPage(livePage);
    if (!projections.length) return;
    const background = getComputedStyle(document.body).backgroundColor;
    for (const piece of container.children) {
      (piece as HTMLElement).style.backgroundColor = background;
      piece.append(...projections.map(projection => projection.cloneNode(true)));
    }
    root.dataset.shardsReady = '';
    livePage.dataset.shardsReady = '';
    return () => {
      delete root.dataset.shardsReady;
      delete livePage.dataset.shardsReady;
      for (const piece of container.children) piece.replaceChildren();
    };
  }, [page, reduced]);

  function finish(event: AnimationEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && event.animationName === 'doom-takeover-presence') onFinish();
  }

  return <div ref={layer} className="doom-takeover" data-doom-still={reduced ? '' : undefined} aria-hidden="true" inert onAnimationEnd={finish}>
    <div className="doom-takeover-landscape" />
    <div className="doom-takeover-mask" />
    {!reduced && <>
      <svg className="doom-takeover-cracks" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        {faults.map((fault, i) => <path key={i} pathLength="1" style={{ '--crack-delay': `${[60, 150, 235, 150, 60][i]}ms` } as CSSProperties} d={`M${[impact, ...fault].map(point => point.join(' ')).join('L')}`} />)}
        {forks.map((fork, i) => <path key={i} className="doom-takeover-fork" pathLength="1" style={{ '--crack-delay': `${[255, 290, 350, 320, 255][i]}ms` } as CSSProperties} d={fork} />)}
      </svg>
      <div className="doom-shards" ref={pieces}>
        {shards.map((clip, i) => {
          const [x, y, rotation] = drift[i];
          return <div className="doom-shard" key={clip} style={{ clipPath: clip, '--shard-x': x, '--shard-y': y, '--shard-turn': rotation } as CSSProperties} />;
        })}
      </div>
    </>}
  </div>;
}
