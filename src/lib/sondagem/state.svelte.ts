// estado de performance da obra (o canvas da banda).

import { browser } from "$app/environment";

// qualidade: 1 desktop, 0.5 primeiro degrade, 0 mobile / segundo degrade.
// o watchdog de frame-time só desce, nunca sobe.
export const perf = $state({
  quality: browser
    ? window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768
      ? 0
      : 1
    : 1,
});

export function degrade() {
  perf.quality = Math.max(0, perf.quality - 0.5);
}
