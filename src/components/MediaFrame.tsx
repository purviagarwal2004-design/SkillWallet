import { useState } from 'react';
import { PlateVariant, SkillCategory } from '../types/skillswap';

interface MediaFrameProps {
  imageUrl?: string;
  plateVariant?: PlateVariant;
  category: SkillCategory;
  alt: string;
  className?: string;
}

function EditorialPlate({ variant, category }: { variant?: PlateVariant; category: SkillCategory }) {
  if (variant === 'timeline') {
    return (
      <div className="relative h-full w-full bg-[#102027] text-white flex items-center justify-center overflow-hidden p-5">
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="tlGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F766E" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#1E293B" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="320" height="240" fill="url(#tlGrad)" />
          {/* Time ruler */}
          {Array.from({ length: 13 }).map((_, idx) => (
            <line
              key={idx}
              x1={24 + idx * 22}
              y1={28}
              x2={24 + idx * 22}
              y2={idx % 3 === 0 ? 44 : 36}
              stroke="#94A3B8"
              strokeWidth="1"
              strokeOpacity="0.6"
            />
          ))}
          <line x1="20" y1="44" x2="300" y2="44" stroke="#334155" strokeWidth="1" />
          {/* Video tracks */}
          <rect x="24" y="64" width="96" height="28" rx="4" fill="#0F766E" fillOpacity="0.9" />
          <rect x="128" y="64" width="112" height="28" rx="4" fill="#14B8A6" fillOpacity="0.55" />
          <rect x="248" y="64" width="46" height="28" rx="4" fill="#0D9488" fillOpacity="0.7" />
          <rect x="52" y="102" width="128" height="24" rx="4" fill="#E2E8F0" fillOpacity="0.22" />
          <rect x="188" y="102" width="90" height="24" rx="4" fill="#F59E0B" fillOpacity="0.6" />
          {/* Audio waveform */}
          <rect x="24" y="140" width="270" height="44" rx="4" fill="#0F172A" fillOpacity="0.65" stroke="#334155" strokeWidth="1" />
          {Array.from({ length: 34 }).map((_, i) => {
            const h = 8 + ((i * 17 + 11) % 24);
            return (
              <rect
                key={i}
                x={32 + i * 7.5}
                y={162 - h / 2}
                width="3"
                height={h}
                rx="1.5"
                fill={i > 12 && i < 23 ? '#5EEAD4' : '#64748B'}
              />
            );
          })}
          {/* Playhead */}
          <line x1="158" y1="22" x2="158" y2="210" stroke="#F8FAFC" strokeWidth="1.5" />
          <polygon points="152,20 164,20 158,30" fill="#F8FAFC" />
          <text x="24" y="212" fill="#94A3B8" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            00:00:14:08 · COLOR + AUDIO
          </text>
        </svg>
      </div>
    );
  }

  if (variant === 'structures') {
    return (
      <div className="relative h-full w-full bg-[#F1F5F9] flex items-center justify-center overflow-hidden p-5">
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          <pattern id="dotGrid" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1.1" fill="#CBD5E1" />
          </pattern>
          <rect width="320" height="240" fill="url(#dotGrid)" />
          {/* Binary tree edges */}
          <line x1="160" y1="54" x2="96" y2="112" stroke="#0F766E" strokeWidth="2" />
          <line x1="160" y1="54" x2="224" y2="112" stroke="#0F766E" strokeWidth="2" />
          <line x1="96" y1="112" x2="60" y2="170" stroke="#64748B" strokeWidth="1.5" />
          <line x1="96" y1="112" x2="132" y2="170" stroke="#64748B" strokeWidth="1.5" />
          <line x1="224" y1="112" x2="188" y2="170" stroke="#64748B" strokeWidth="1.5" />
          <line x1="224" y1="112" x2="260" y2="170" stroke="#0F766E" strokeWidth="2" strokeDasharray="4 4" />
          {/* Nodes */}
          {[
            { x: 160, y: 54, label: '08', active: true },
            { x: 96, y: 112, label: '04', active: true },
            { x: 224, y: 112, label: '12', active: true },
            { x: 60, y: 170, label: '02', active: false },
            { x: 132, y: 170, label: '06', active: false },
            { x: 188, y: 170, label: '10', active: false },
            { x: 260, y: 170, label: '14', active: false },
          ].map((node) => (
            <g key={node.label}>
              <circle
                cx={node.x}
                cy={node.y}
                r="20"
                fill={node.active ? '#0F766E' : '#FFFFFF'}
                stroke={node.active ? '#0F766E' : '#94A3B8'}
                strokeWidth="1.75"
              />
              <text
                x={node.x}
                y={node.y + 4}
                textAnchor="middle"
                fontSize="12"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="600"
                fill={node.active ? '#FFFFFF' : '#0F172A'}
              >
                {node.label}
              </text>
            </g>
          ))}
          <text x="20" y="220" fill="#475569" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            O(log n) TRAVERSAL STUDY
          </text>
        </svg>
      </div>
    );
  }

  if (variant === 'grid') {
    return (
      <div className="relative h-full w-full bg-[#ECEFED] flex items-center justify-center overflow-hidden p-5">
        <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
          {/* Editorial page skeleton */}
          <rect x="28" y="22" width="264" height="196" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
          {/* Column guides */}
          {[72, 116, 160, 204, 248].map((x) => (
            <line key={x} x1={x} y1="22" x2={x} y2="218" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
          ))}
          {/* Masthead block */}
          <rect x="44" y="40" width="128" height="22" rx="2" fill="#0F172A" />
          <rect x="44" y="68" width="90" height="6" rx="1" fill="#94A3B8" />
          <rect x="220" y="40" width="56" height="18" rx="2" fill="#0F766E" />
          {/* Asymmetric grid frames */}
          <rect x="44" y="92" width="144" height="68" rx="2" fill="#E6F4F1" stroke="#0F766E" strokeWidth="1" />
          <rect x="200" y="92" width="76" height="30" rx="2" fill="#F1F5F9" />
          <rect x="200" y="130" width="76" height="30" rx="2" fill="#F1F5F9" />
          {/* Baseline copy bars */}
          <rect x="44" y="176" width="72" height="6" rx="1" fill="#CBD5E1" />
          <rect x="44" y="188" width="60" height="6" rx="1" fill="#E2E8F0" />
          <rect x="128" y="176" width="72" height="6" rx="1" fill="#CBD5E1" />
          <rect x="128" y="188" width="64" height="6" rx="1" fill="#E2E8F0" />
          <rect x="212" y="176" width="64" height="6" rx="1" fill="#CBD5E1" />
          <text x="44" y="209" fill="#64748B" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            12-COL · CLAMP() · 8PX RHYTHM
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-[#0F172A] flex items-center justify-center overflow-hidden p-5">
      <svg viewBox="0 0 320 240" className="h-full w-full" aria-hidden="true">
        {/* Automation pipeline blocks */}
        <rect x="28" y="42" width="264" height="156" rx="6" fill="#1E293B" stroke="#334155" strokeWidth="1" />
        <rect x="46" y="64" width="68" height="44" rx="4" fill="#0F172A" stroke="#475569" strokeWidth="1" />
        <text x="80" y="84" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="IBM Plex Mono, monospace">
          CSV
        </text>
        <text x="80" y="98" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">
          input/
        </text>

        <line x1="114" y1="86" x2="132" y2="86" stroke="#14B8A6" strokeWidth="1.75" />
        <polygon points="131,82 138,86 131,90" fill="#14B8A6" />

        <rect x="138" y="64" width="68" height="44" rx="4" fill="#0F766E" />
        <text x="172" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontFamily="IBM Plex Mono, monospace">
          clean()
        </text>
        <text x="172" y="98" textAnchor="middle" fill="#CCFBF1" fontSize="8" fontFamily="IBM Plex Mono, monospace">
          pathlib
        </text>

        <line x1="206" y1="86" x2="224" y2="86" stroke="#14B8A6" strokeWidth="1.75" />
        <polygon points="223,82 230,86 223,90" fill="#14B8A6" />

        <rect x="230" y="64" width="44" height="44" rx="4" fill="#0F172A" stroke="#475569" strokeWidth="1" />
        <text x="252" y="84" textAnchor="middle" fill="#5EEAD4" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          PDF
        </text>
        <text x="252" y="98" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">
          out/
        </text>

        {/* Progress bars */}
        <rect x="46" y="130" width="228" height="8" rx="4" fill="#0F172A" />
        <rect x="46" y="130" width="176" height="8" rx="4" fill="#14B8A6" />
        <rect x="46" y="150" width="228" height="8" rx="4" fill="#0F172A" />
        <rect x="46" y="150" width="128" height="8" rx="4" fill="#F59E0B" fillOpacity="0.85" />

        <text x="46" y="182" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          {category.toUpperCase()} · BATCH SCRIPT FLOW
        </text>
      </svg>
    </div>
  );
}

export function MediaFrame({ imageUrl, plateVariant, category, alt, className = '' }: MediaFrameProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#E9EDF1] ${className}`}>
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <EditorialPlate variant={plateVariant} category={category} />
    </div>
  );
}
