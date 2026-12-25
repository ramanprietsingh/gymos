import React from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

export type NetworkFocusMode = 'attendance' | 'billing' | 'cloud';

interface GymNetworkMapCanvasProps {
  activeFocus: NetworkFocusMode;
}

export function GymNetworkMapCanvas({ activeFocus }: GymNetworkMapCanvasProps) {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 110, damping: 22 });
  const smoothY = useSpring(pointerY, { stiffness: 110, damping: 22 });

  const stageTranslateX = useTransform(smoothX, [-1, 1], [-14, 14]);
  const stageTranslateY = useTransform(smoothY, [-1, 1], [-8, 8]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const focusAccent =
    activeFocus === 'attendance'
      ? '#2563eb'
      : activeFocus === 'billing'
      ? '#e11d48'
      : '#059669';

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden select-none pointer-events-auto bg-linear-to-b from-[#f3f8ff] via-[#e7f1fd] to-[#dceafa]"
    >
      {/* Subtle Architectural Blueprint Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-65"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(37, 99, 235, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(37, 99, 235, 0.08) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Interactive Gym Arena Scene */}
      <motion.div
        style={{ x: stageTranslateX, y: stageTranslateY }}
        className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none"
      >
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="w-[103%] h-[103%] max-w-none"
        >
          <defs>
            <linearGradient id="wallGlass" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#eff6ff" stopOpacity="0.35" />
            </linearGradient>
            <linearGradient id="gymFloorMat" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#bfdbfe" />
              <stop offset="18%" stopColor="#1e3a8a" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="spotCone" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="cobaltPlateGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
            <radialGradient id="floorSpotlight" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={focusAccent} stopOpacity="0.32" />
              <stop offset="100%" stopColor={focusAccent} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ceiling Truss Beam */}
          <rect x="0" y="0" width="1600" height="46" fill="#1e3a8a" opacity="0.14" />
          <line x1="0" y1="46" x2="1600" y2="46" stroke="#93c5fd" strokeWidth="2" />

          {/* Left & Right Tall Gym Studio Glass Bays */}
          {[65, 290, 1115, 1340].map((wx, idx) => (
            <g key={`win-${idx}`} transform={`translate(${wx}, 62)`}>
              <rect
                x="0"
                y="0"
                width="190"
                height="490"
                rx="10"
                fill="url(#wallGlass)"
                stroke="#bfdbfe"
                strokeWidth="2"
              />
              <line x1="95" y1="0" x2="95" y2="490" stroke="#dbeafe" strokeWidth="1.5" />
              <line x1="0" y1="160" x2="190" y2="160" stroke="#dbeafe" strokeWidth="1.5" />
              <line x1="0" y1="330" x2="190" y2="330" stroke="#dbeafe" strokeWidth="1.5" />
            </g>
          ))}

          {/* Overhead Gym Light Cones */}
          {[205, 415, 1185, 1415].map((lx, idx) => (
            <g key={`light-${idx}`}>
              <rect x={lx - 26} y="42" width="52" height="10" rx="4" fill="#1e40af" />
              <polygon
                points={`${lx - 20},52 ${lx + 20},52 ${lx + 115},665 ${lx - 115},665`}
                fill="url(#spotCone)"
              />
            </g>
          ))}

          {/* Dumbbell Rack Silhouette (Left Wall) */}
          <g transform="translate(300, 315)" opacity="0.85">
            <rect x="0" y="210" width="210" height="12" rx="4" fill="#334155" />
            <rect x="0" y="246" width="210" height="12" rx="4" fill="#334155" />
            <rect x="18" y="210" width="10" height="90" fill="#1e293b" />
            <rect x="182" y="210" width="10" height="90" fill="#1e293b" />
            {[38, 72, 106, 140, 170].map((dx, i) => (
              <g key={i} transform={`translate(${dx}, 202)`}>
                <rect x="-10" y="-4" width="20" height="8" rx="2" fill="#1d4ed8" />
                <rect x="-10" y="32" width="20" height="8" rx="2" fill="#dc2626" />
              </g>
            ))}
          </g>

          {/* Rubber Gym Flooring & Conditioning Turf Lanes */}
          <rect x="0" y="650" width="1600" height="250" fill="url(#gymFloorMat)" />
          <line x1="0" y1="650" x2="1600" y2="650" stroke="#60a5fa" strokeWidth="3" />
          {[140, 320, 500, 1100, 1280, 1460].map((fx, idx) => (
            <line
              key={`lane-${idx}`}
              x1={fx}
              y1="650"
              x2={fx + (fx < 800 ? -70 : 70)}
              y2="900"
              stroke="rgba(147, 197, 253, 0.22)"
              strokeWidth="2"
              strokeDasharray="10 8"
            />
          ))}

          {/* =============================================================== */}
          {/* LEFT ATHLETE 1: BOY PERFORMING BARBELL SQUATS IN POWER RACK     */}
          {/* =============================================================== */}
          <g transform="translate(205, 650)">
            <ellipse cx="0" cy="10" rx="115" ry="22" fill="url(#floorSpotlight)" />
            <ellipse cx="0" cy="6" rx="88" ry="14" fill="rgba(15,23,42,0.45)" />

            {/* Power Squat Rack Frame Behind Athlete */}
            <g>
              <rect x="-86" y="-295" width="12" height="300" rx="3" fill="#1e40af" />
              <rect x="74" y="-295" width="12" height="300" rx="3" fill="#1e40af" />
              <rect x="-92" y="-302" width="184" height="14" rx="4" fill="#0f172a" />
              <rect x="-74" y="-128" width="148" height="7" rx="3" fill="#64748b" />
            </g>

            {/* Fixed Athletic Shoes Anchored on Floor */}
            <rect x="-40" y="-12" width="26" height="12" rx="5" fill="#0f172a" />
            <rect x="14" y="-12" width="26" height="12" rx="5" fill="#0f172a" />

            {/* Articulated Legs: Fixed Ankles, Bending Knees, Hips Dropping to Parallel */}
            <motion.path
              animate={{
                d: [
                  'M-26,-10 L-32,-58 L-18,-112',
                  'M-26,-10 L-42,-52 L-20,-70',
                  'M-26,-10 L-32,-58 L-18,-112',
                ],
              }}
              transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
              fill="none"
              stroke="#1e293b"
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <motion.path
              animate={{
                d: [
                  'M26,-10 L32,-58 L18,-112',
                  'M26,-10 L42,-52 L20,-70',
                  'M26,-10 L32,-58 L18,-112',
                ],
              }}
              transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
              fill="none"
              stroke="#1e293b"
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Synchronized Hips + Torso + Neck + Head + Barbell (+42px Squat Depth) */}
            <motion.g
              animate={{ y: [0, 42, 0] }}
              transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path d="M-28,-118 L28,-118 L34,-84 L-34,-84 Z" fill="#1d4ed8" />
              <path d="M-24,-192 L24,-192 L26,-116 L-26,-116 Z" fill="#2563eb" />
              <rect x="-7" y="-204" width="14" height="16" rx="4" fill="#f3c6a5" />
              <circle cx="0" cy="-218" r="18" fill="#f3c6a5" />
              <path
                d="M-18,-222 C-16,-240 16,-240 18,-222 C10,-228 -10,-228 -18,-222 Z"
                fill="#0f172a"
              />

              {/* Hands Locked onto Olympic Barbell on Traps */}
              <path
                d="M-24,-186 L-48,-172 L-48,-192"
                fill="none"
                stroke="#f3c6a5"
                strokeWidth="11"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M24,-186 L48,-172 L48,-192"
                fill="none"
                stroke="#f3c6a5"
                strokeWidth="11"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <rect x="-112" y="-198" width="224" height="7" rx="3.5" fill="#334155" />
              <rect
                x="-102"
                y="-234"
                width="12"
                height="78"
                rx="4"
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <rect
                x="-86"
                y="-242"
                width="14"
                height="94"
                rx="4"
                fill="url(#cobaltPlateGrad)"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <rect
                x="72"
                y="-242"
                width="14"
                height="94"
                rx="4"
                fill="url(#cobaltPlateGrad)"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <rect
                x="90"
                y="-234"
                width="12"
                height="78"
                rx="4"
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </motion.g>
          </g>

          {/* =============================================================== */}
          {/* LEFT ATHLETE 2: GIRL DOING ALTERNATING DUMBBELL CURLS           */}
          {/* Uses exact shoulder->elbow->hand path math (zero CSS pivot bug) */}
          {/* =============================================================== */}
          <g transform="translate(415, 650)">
            <ellipse cx="0" cy="6" rx="64" ry="12" fill="rgba(15,23,42,0.42)" />

            {/* Fixed Sneakers & Leggings */}
            <rect x="-26" y="-11" width="20" height="11" rx="4" fill="#0f172a" />
            <rect x="6" y="-11" width="20" height="11" rx="4" fill="#0f172a" />
            <line
              x1="-16"
              y1="-11"
              x2="-14"
              y2="-106"
              stroke="#1e293b"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <line
              x1="16"
              y1="-11"
              x2="14"
              y2="-106"
              stroke="#1e293b"
              strokeWidth="14"
              strokeLinecap="round"
            />

            <motion.g
              animate={{ y: [0, -2, 0] }}
              transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
            >
              {/* Athletic Coral Top & High Waist */}
              <path d="M-19,-184 L19,-184 L22,-106 L-22,-106 Z" fill="#e11d48" />
              <rect x="-21" y="-120" width="42" height="18" rx="4" fill="#0f172a" />

              {/* Connected Neck & Head + Flowing Ponytail */}
              <rect x="-6" y="-198" width="12" height="18" rx="4" fill="#f3c6a5" />
              <motion.path
                animate={{
                  d: [
                    'M13,-214 C28,-218 33,-196 26,-176',
                    'M13,-214 C31,-216 36,-194 29,-174',
                    'M13,-214 C28,-218 33,-196 26,-176',
                  ],
                }}
                transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
                fill="none"
                stroke="#0f172a"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <circle cx="0" cy="-210" r="16" fill="#f3c6a5" />
              <path
                d="M-16,-214 C-14,-232 14,-232 16,-214 C8,-222 -8,-222 -16,-214 Z"
                fill="#0f172a"
              />

              {/* LEFT UPPER ARM (Fixed Shoulder -21,-178 to Elbow -28,-134) */}
              <line
                x1="-21"
                y1="-178"
                x2="-28"
                y2="-134"
                stroke="#f3c6a5"
                strokeWidth="10"
                strokeLinecap="round"
              />
              {/* LEFT FOREARM (Exact Pinned Elbow -28,-134 -> Front-View Curl) */}
              <motion.path
                animate={{
                  d: [
                    'M-28,-134 L-32,-92',
                    'M-28,-134 L-30,-128',
                    'M-28,-134 L-26,-170',
                    'M-28,-134 L-30,-128',
                    'M-28,-134 L-32,-92',
                  ],
                }}
                transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
                fill="none"
                stroke="#f3c6a5"
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* LEFT DUMBBELL Locked to Left Hand */}
              <motion.g
                animate={{
                  x: [-32, -30, -26, -30, -32],
                  y: [-92, -128, -170, -128, -92],
                  scale: [1, 1.1, 1, 1.1, 1],
                }}
                transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
              >
                <rect x="-13" y="-3" width="26" height="6" rx="2" fill="#475569" />
                <rect x="-17" y="-9" width="7" height="18" rx="2" fill="#0284c7" />
                <rect x="10" y="-9" width="7" height="18" rx="2" fill="#0284c7" />
                <circle cx="0" cy="0" r="4.5" fill="#f3c6a5" />
              </motion.g>

              {/* RIGHT UPPER ARM (Fixed Shoulder 21,-178 to Elbow 28,-134) */}
              <line
                x1="21"
                y1="-178"
                x2="28"
                y2="-134"
                stroke="#f3c6a5"
                strokeWidth="10"
                strokeLinecap="round"
              />
              {/* RIGHT FOREARM (Alternating Front-View Curl) */}
              <motion.path
                animate={{
                  d: [
                    'M28,-134 L26,-170',
                    'M28,-134 L30,-128',
                    'M28,-134 L32,-92',
                    'M28,-134 L30,-128',
                    'M28,-134 L26,-170',
                  ],
                }}
                transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
                fill="none"
                stroke="#f3c6a5"
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* RIGHT DUMBBELL Locked to Right Hand */}
              <motion.g
                animate={{
                  x: [26, 30, 32, 30, 26],
                  y: [-170, -128, -92, -128, -170],
                  scale: [1, 1.1, 1, 1.1, 1],
                }}
                transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
              >
                <rect x="-13" y="-3" width="26" height="6" rx="2" fill="#475569" />
                <rect x="-17" y="-9" width="7" height="18" rx="2" fill="#0284c7" />
                <rect x="10" y="-9" width="7" height="18" rx="2" fill="#0284c7" />
                <circle cx="0" cy="0" r="4.5" fill="#f3c6a5" />
              </motion.g>
            </motion.g>
          </g>

          {/* =============================================================== */}
          {/* RIGHT ATHLETE 3: GIRL DOING OLYMPIC DEADLIFTS (PROPER FORM)     */}
          {/* =============================================================== */}
          <g transform="translate(1185, 650)">
            {/* Deadlift Platform Deck */}
            <rect
              x="-105"
              y="-6"
              width="210"
              height="18"
              rx="5"
              fill="#1e3a8a"
              stroke="#60a5fa"
              strokeWidth="2"
            />
            <rect x="-52" y="-6" width="104" height="18" fill="#3b82f6" opacity="0.35" />

            {/* Fixed Shoes & Vertical Shins */}
            <rect x="-34" y="-14" width="24" height="10" rx="4" fill="#0f172a" />
            <rect x="10" y="-14" width="24" height="10" rx="4" fill="#0f172a" />
            <line
              x1="-22"
              y1="-12"
              x2="-24"
              y2="-72"
              stroke="#0f172a"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <line
              x1="22"
              y1="-12"
              x2="24"
              y2="-72"
              stroke="#0f172a"
              strokeWidth="14"
              strokeLinecap="round"
            />

            {/* Thighs Bridging Fixed Knees (-72) to Rising Hips (-94 -> -148) */}
            <motion.path
              animate={{
                d: [
                  'M-24,-72 L-18,-94 M24,-72 L18,-94',
                  'M-24,-72 L-18,-148 M24,-72 L18,-148',
                  'M-24,-72 L-18,-94 M24,-72 L18,-94',
                ],
              }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              fill="none"
              stroke="#0f172a"
              strokeWidth="15"
              strokeLinecap="round"
            />

            {/* Synchronized Torso + Neck + Head + Straight Arms + Barbell (-54px Pull) */}
            <motion.g
              animate={{ y: [0, -54, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              {/* Athletic Teal Training Top & Waistband */}
              <path d="M-21,-156 L21,-156 L24,-88 L-24,-88 Z" fill="#0d9488" />
              <rect x="-23" y="-102" width="46" height="18" rx="4" fill="#0f172a" />

              {/* Connected Neck, Head & High Bun */}
              <rect x="-6" y="-170" width="12" height="18" rx="4" fill="#f3c6a5" />
              <circle cx="0" cy="-206" r="8" fill="#0f172a" />
              <circle cx="0" cy="-182" r="16" fill="#f3c6a5" />
              <path d="M-16,-186 C-14,-202 14,-202 16,-186 Z" fill="#0f172a" />

              {/* Straight Arms Locked onto Barbell at (y = -36) */}
              <line
                x1="-21"
                y1="-148"
                x2="-34"
                y2="-36"
                stroke="#f3c6a5"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <line
                x1="21"
                y1="-148"
                x2="34"
                y2="-36"
                stroke="#f3c6a5"
                strokeWidth="9"
                strokeLinecap="round"
              />

              {/* Olympic Barbell + Green/Cobalt Plates */}
              <rect x="-98" y="-39" width="196" height="6" rx="3" fill="#334155" />
              <rect
                x="-92"
                y="-68"
                width="11"
                height="64"
                rx="3.5"
                fill="#16a34a"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <rect
                x="-78"
                y="-73"
                width="13"
                height="74"
                rx="3.5"
                fill="url(#cobaltPlateGrad)"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <rect
                x="65"
                y="-73"
                width="13"
                height="74"
                rx="3.5"
                fill="url(#cobaltPlateGrad)"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <rect
                x="81"
                y="-68"
                width="11"
                height="64"
                rx="3.5"
                fill="#16a34a"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle cx="-34" cy="-36" r="4.5" fill="#f3c6a5" />
              <circle cx="34" cy="-36" r="4.5" fill="#f3c6a5" />
            </motion.g>
          </g>

          {/* =============================================================== */}
          {/* RIGHT ATHLETE 4: BOY DOING OVERHEAD BARBELL PRESS (PROPER FORM) */}
          {/* =============================================================== */}
          <g transform="translate(1415, 650)">
            <ellipse cx="0" cy="6" rx="74" ry="13" fill="rgba(15,23,42,0.42)" />

            {/* Planted Stance */}
            <rect x="-30" y="-12" width="22" height="12" rx="4" fill="#0f172a" />
            <rect x="8" y="-12" width="22" height="12" rx="4" fill="#0f172a" />
            <line
              x1="-18"
              y1="-12"
              x2="-16"
              y2="-106"
              stroke="#1e293b"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <line
              x1="18"
              y1="-12"
              x2="16"
              y2="-106"
              stroke="#1e293b"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <path d="M-24,-118 L24,-118 L28,-82 L-28,-82 Z" fill="#0f172a" />
            <path d="M-22,-192 L22,-192 L24,-116 L-24,-116 Z" fill="#ea580c" />
            <rect x="-7" y="-204" width="14" height="16" rx="4" fill="#f3c6a5" />
            <circle cx="0" cy="-216" r="17" fill="#f3c6a5" />
            <path d="M-17,-220 C-15,-238 15,-238 17,-220 Z" fill="#0f172a" />

            {/* Articulated Arms: Fixed Shoulders (±22,-184) -> Elbows -> Moving Hands */}
            <motion.path
              animate={{
                d: [
                  'M-22,-184 L-40,-154 L-42,-188',
                  'M-22,-184 L-36,-218 L-42,-250',
                  'M-22,-184 L-40,-154 L-42,-188',
                ],
              }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
              fill="none"
              stroke="#f3c6a5"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <motion.path
              animate={{
                d: [
                  'M22,-184 L40,-154 L42,-188',
                  'M22,-184 L36,-218 L42,-250',
                  'M22,-184 L40,-154 L42,-188',
                ],
              }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
              fill="none"
              stroke="#f3c6a5"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Synchronized Barbell Travelling Front-Rack (-188) to Overhead (-250) */}
            <motion.g
              animate={{ y: [0, -62, 0] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            >
              <rect x="-88" y="-191" width="176" height="6" rx="3" fill="#334155" />
              <rect
                x="-82"
                y="-217"
                width="11"
                height="58"
                rx="3.5"
                fill="#ea580c"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <rect
                x="-68"
                y="-211"
                width="9"
                height="46"
                rx="3"
                fill="url(#cobaltPlateGrad)"
                stroke="#ffffff"
                strokeWidth="1.2"
              />
              <rect
                x="59"
                y="-211"
                width="9"
                height="46"
                rx="3"
                fill="url(#cobaltPlateGrad)"
                stroke="#ffffff"
                strokeWidth="1.2"
              />
              <rect
                x="71"
                y="-217"
                width="11"
                height="58"
                rx="3.5"
                fill="#ea580c"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle cx="-42" cy="-188" r="5" fill="#f3c6a5" />
              <circle cx="42" cy="-188" r="5" fill="#f3c6a5" />
            </motion.g>
          </g>
        </svg>
      </motion.div>
    </div>
  );
}
