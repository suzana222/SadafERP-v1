import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Player } from '@remotion/player';
import { useEffect, useState } from 'react';
export function PearlScene() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: 'transparent' }}>
      <svg viewBox="0 0 400 230" style={{ width: '100%', height: '100%' }}>
        <defs>
          <radialGradient id="pearl">
            <stop offset="0" stopColor="#fffaf3" />
            <stop offset=".55" stopColor="#f7eee7" />
            <stop offset="1" stopColor="#c3949f" />
          </radialGradient>
        </defs>
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse
            key={i}
            cx="205"
            cy="151"
            rx={23 + i * 2}
            ry={90}
            fill="none"
            stroke="#d8b6b6"
            strokeWidth="1.1"
            opacity={0.24}
            transform={'rotate(' + (i * 23 + Math.sin(frame / fps / 2) * 6) + ' 205 151)'}
          />
        ))}
        <circle cx="204" cy={110 + Math.sin(frame / fps) * 6} r="43" fill="url(#pearl)" />
        <circle
          cx="312"
          cy="54"
          r={4 + interpolate(Math.sin(frame / fps), [-1, 1], [0, 2])}
          fill="#B89A70"
        />
        <path d="M70 65h16M78 57v16" stroke="#B89A70" />
        <circle cx="88" cy="180" r="3" fill="#C3949F" />
      </svg>
    </AbsoluteFill>
  );
}
export function BrandMotion() {
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const handler = () => setReduced(media.matches);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);
  return (
    <div className="brand-motion" aria-hidden="true">
      <Player
        component={PearlScene}
        compositionWidth={400}
        compositionHeight={230}
        durationInFrames={240}
        fps={30}
        autoPlay={!reduced}
        loop
        controls={false}
        clickToPlay={false}
        style={{ width: '100%' }}
      />
    </div>
  );
}
