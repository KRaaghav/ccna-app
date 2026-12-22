import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { Txt, TxtProps } from './Text';

/** A number that counts from one value to another. Shows the final value right away with Reduce Motion. */
export function CountUp({ from = 0, to, duration = 700, delay = 0, prefix = '', suffix = '', ...rest }: { from?: number; to: number; duration?: number; delay?: number; prefix?: string; suffix?: string } & TxtProps) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(from);
  useEffect(() => {
    if (reduce) return;
    let frame = 0;
    const start = Date.now() + delay;
    const tick = () => {
      const p = Math.min(1, Math.max(0, (Date.now() - start) / duration));
      setN(Math.round(from + (to - from) * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to, duration, delay, reduce]);
  return (
    <Txt accessibilityLabel={`${prefix}${to}${suffix}`} {...rest} style={[{ fontVariant: ['tabular-nums'] }, rest.style]}>
      {prefix}
      {reduce ? to : n}
      {suffix}
    </Txt>
  );
}
