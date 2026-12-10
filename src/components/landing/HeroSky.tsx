import { BLUE_CLOUDS, PINK_CLOUDS, RAYS } from "./skyArt";

/**
 * The hero's sky: sun rays, a rising sun, drifting blue clouds and layered pink clouds.
 * Each layer animates on its own (see .sky-* in globals.css); still for reduced motion.
 */
export function HeroSky() {
  // The sun and rays pivot on the sun's centre.
  const pivot = { transformBox: "view-box", transformOrigin: "959px 826px" } as const;
  return (
    <svg viewBox="0 0 1918 1049" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="sky-sun" x1="959" y1="587" x2="959" y2="805.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FED59A" />
          <stop offset="1" stopColor="white" />
        </linearGradient>
      </defs>
      <g className="sky-rays" style={pivot}>
        {RAYS.map((d) => <path key={d.slice(0, 24)} d={d} fill="#FFD500" fillOpacity={0.13} />)}
      </g>
      <g className="sky-sun">
        <ellipse cx="959" cy="826" rx="244" ry="239" fill="url(#sky-sun)" />
      </g>
      {BLUE_CLOUDS.map(([outline, fill], i) => (
        <g key={i} className={`sky-cloud sky-cloud-${i}`} style={{ transformBox: "fill-box" }}>
          <path d={outline} fill="#C8E3FF" />
          <path d={fill} fill="#DCEDFE" />
        </g>
      ))}
      {PINK_CLOUDS.map((d, i) => (
        <path key={i} d={d} fill={["#F555EA", "#FFB8FA", "#FFE8FE"][i]} className={`sky-pink sky-pink-${i}`} />
      ))}
    </svg>
  );
}
