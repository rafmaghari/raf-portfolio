export const rafLockup = '/doomsday/ccc/lockup-A3-dark.svg';

// Supplied Code Coffee and Chill artwork. Stack the eagerly decoded poses in the
// lazy player so the finale can change expression without a network-dependent cut.
export function rafChibi() {
  return ['talk', 'surprised', 'wink'].map(pose => (
    `<img class="raf-pose" data-raf-pose="${pose}" src="/doomsday/ccc/raf-${pose}.webp" alt="" decoding="async" />`
  )).join('');
}
