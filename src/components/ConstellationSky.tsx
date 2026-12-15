import styles from './ConstellationSky.module.css';

const groups = [
  { points: [[70, 14], [78, 9], [86, 17], [93, 12], [89, 30], [76, 29]], links: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5]] },
  { points: [[14, 75], [24, 68], [34, 75], [28, 88], [18, 89]], links: [[0, 1], [1, 2], [2, 3], [3, 4]] },
] as const;

const stars = [
  [3, 8, 1], [10, 57, 2], [17, 45, 0], [36, 9, 2], [42, 29, 0], [53, 14, 0],
  [59, 50, 2], [64, 9, 1], [73, 60, 0], [84, 51, 1], [94, 63, 2], [45, 92, 2],
] as const;

export default function ConstellationSky({ preview = false }: { preview?: boolean }) {
  return (
    <div className={`${styles.sky} ${preview ? styles.preview : ''}`} aria-hidden="true" data-constellation-sky>
      <div className={styles.nebula} />
      <svg className={styles.constellations} viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <filter id={preview ? 'preview-sky-glow' : 'site-sky-glow'} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation=".7" />
          </filter>
          <linearGradient id={preview ? 'preview-sky-line' : 'site-sky-line'} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#82d6ff" stopOpacity=".86" />
            <stop offset=".5" stopColor="#b9c5ff" stopOpacity=".65" />
            <stop offset="1" stopColor="#f2dabc" stopOpacity=".78" />
          </linearGradient>
        </defs>
        {groups.map((group, groupIndex) => (
          <g key={groupIndex} className={styles.cluster} style={{ animationDelay: `${groupIndex * -2.1}s` }}>
            {group.links.map(([a, b]) => {
              const start = group.points[a];
              const end = group.points[b];
              if (!start || !end) return null;
              return <line key={`${a}-${b}`} x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} stroke={`url(#${preview ? 'preview-sky-line' : 'site-sky-line'})`} strokeWidth="1" vectorEffect="non-scaling-stroke" />;
            })}
            {group.points.map(([x, y], index) => (
              <g key={`${x}-${y}`}>
                <circle cx={x} cy={y} r={index % 3 === 0 ? '.8' : '.55'} fill="#9ed6ff" opacity=".85" filter={`url(#${preview ? 'preview-sky-glow' : 'site-sky-glow'})`} />
                <circle cx={x} cy={y} r={index % 3 === 0 ? '.25' : '.18'} fill="#f7fbff" />
              </g>
            ))}
          </g>
        ))}
        {stars.map(([x, y, phase]) => (
          <g key={`${x}-${y}`} className={styles.twinkle} style={{ animationDelay: `${phase * -1.7}s` }}>
            <circle cx={x} cy={y} r=".52" fill="#9bcfff" opacity=".72" filter={`url(#${preview ? 'preview-sky-glow' : 'site-sky-glow'})`} />
            <circle cx={x} cy={y} r=".13" fill="#fff" />
          </g>
        ))}
      </svg>
      <div className={styles.shade} />
    </div>
  );
}
