import React from 'react';

// ============================================================================
// BugattiSVG — hand-crafted vector hypercar (v2.2.17)
// ============================================================================
// Stylized side-profile luxury hypercar in pure SVG. Two-tone Bugatti blue +
// dark accents, gradient-shaded body for chrome feel, two independently-
// rotatable wheels (id="wheel-front" / id="wheel-rear" at the END of the
// markup so they render on top of the body).
//
// viewBox: 0 0 800 280. Wheels centered at (165, 198) and (615, 198), r=62.
// To rotate a wheel: target the <g> by id, transform-origin = its center.
// ============================================================================

export default function BugattiSVG({ className = '', style }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 800 280"
      className={className}
      style={style}
      aria-label="Bugatti Chiron — Car Destroyer hero vehicle"
    >
      <defs>
        {/* Body paint: top-bright Bugatti blue → bottom-deep navy. */}
        <linearGradient id="cdBodyPaint" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#5BA8FF" />
          <stop offset="35%"  stopColor="#2E7BE0" />
          <stop offset="70%"  stopColor="#1E5FB8" />
          <stop offset="100%" stopColor="#0E3A78" />
        </linearGradient>

        {/* Lower rocker panel / sill — darker accent strip. */}
        <linearGradient id="cdRocker" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#1a1a1a" />
          <stop offset="100%" stopColor="#000000" />
        </linearGradient>

        {/* Window tint */}
        <linearGradient id="cdGlass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#3a4a5a" />
          <stop offset="100%" stopColor="#0a1018" />
        </linearGradient>

        {/* Alloy wheel — radial gunmetal */}
        <radialGradient id="cdAlloy" cx="0.45" cy="0.40" r="0.55">
          <stop offset="0%"   stopColor="#a0a0a0" />
          <stop offset="55%"  stopColor="#555555" />
          <stop offset="100%" stopColor="#2a2a2a" />
        </radialGradient>

        {/* Shadow blur */}
        <filter id="cdShadow" x="-10%" y="-50%" width="120%" height="200%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="6" />
          <feComponentTransfer><feFuncA type="linear" slope="0.6" /></feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Top edge highlight on body */}
        <linearGradient id="cdTopGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="400" cy="262" rx="320" ry="9" fill="#000" opacity="0.45"
        style={{ filter: 'blur(6px)' }} />

      {/* ----- Body silhouette ----- */}
      {/* The path traces a sleek Bugatti-Chiron-style side-profile:
          long pointed front, low arching roofline, sculpted side, short
          rear deck. Wheel-arch cutouts are circular notches above the
          two wheel positions (165, 198) and (615, 198). */}
      <path
        d="
          M 60 215
          L 60 195
          C 60 170, 80 145, 130 140
          L 240 120
          C 290 92, 360 70, 460 72
          C 540 73, 600 78, 660 96
          L 720 120
          C 760 135, 770 170, 770 200
          L 770 215
          A 60 60 0 0 0 615 215
          L 215 215
          A 60 60 0 0 0 60 215
          Z
        "
        fill="url(#cdBodyPaint)"
      />

      {/* Top highlight — thin reflective band along the roof to imply chrome */}
      <path
        d="
          M 290 84
          C 360 74, 460 73, 555 80
          C 545 88, 460 84, 295 92
          Z
        "
        fill="url(#cdTopGlow)"
        opacity="0.55"
      />

      {/* Greenhouse / windows — single curved glass area */}
      <path
        d="
          M 270 116
          C 320 86, 380 76, 460 78
          C 530 79, 580 86, 605 102
          L 575 122
          C 540 110, 495 105, 455 106
          C 405 107, 360 113, 320 124
          Z
        "
        fill="url(#cdGlass)"
      />

      {/* Side character line — the signature curving body sweep */}
      <path
        d="
          M 110 175
          C 200 160, 350 158, 520 162
          C 590 164, 660 168, 720 178
        "
        stroke="#0c2c5a"
        strokeWidth="1.5"
        fill="none"
        opacity="0.7"
      />

      {/* Rocker panel / dark lower sill */}
      <path
        d="
          M 78 215
          L 88 230
          L 240 230
          A 60 60 0 0 1 290 230
          L 510 230
          A 60 60 0 0 1 560 230
          L 720 230
          L 730 215
          A 60 60 0 0 0 615 215
          L 215 215
          A 60 60 0 0 0 78 215
          Z
        "
        fill="url(#cdRocker)"
      />

      {/* Front horseshoe grille hint (small curved dark element) */}
      <path
        d="
          M 75 175
          C 65 175, 60 185, 65 195
          C 70 198, 78 198, 82 195
          C 88 188, 88 178, 82 175
          C 80 174, 77 174, 75 175
          Z
        "
        fill="#0a0a0a"
      />

      {/* Headlight — small bright pill */}
      <ellipse cx="105" cy="155" rx="22" ry="6" fill="#fff8dd" opacity="0.95" />
      <ellipse cx="105" cy="155" rx="14" ry="3.5" fill="#ffffff" />

      {/* MARK decal on the side */}
      <text
        x="400" y="184"
        textAnchor="middle"
        fontFamily="Arial Black, Arial, sans-serif"
        fontSize="28"
        fontWeight="900"
        fill="#ffffff"
        opacity="0.95"
        style={{ letterSpacing: '2px' }}
      >MARK</text>

      {/* ----- WHEELS (at the end so they layer on top of the body) -----
          Both wheels are identical except for translate. Each <g> has
          its rotation transform applied via CSS (set transform-origin
          to the wheel's center). 8-spoke rotationally-symmetric pattern. */}
      <g id="wheel-front">
        {/* Tire */}
        <circle cx="165" cy="198" r="62" fill="#0e0e0e" />
        <circle cx="165" cy="198" r="54" fill="#1a1a1a" />
        {/* Alloy face */}
        <circle cx="165" cy="198" r="48" fill="url(#cdAlloy)" />
        {/* 8 spokes via lines (rotationally symmetric) */}
        <g stroke="#1a1a1a" strokeWidth="9" strokeLinecap="round" fill="none">
          <line x1="165" y1="152" x2="165" y2="244" />
          <line x1="119" y1="198" x2="211" y2="198" />
          <line x1="132" y1="165" x2="198" y2="231" />
          <line x1="132" y1="231" x2="198" y2="165" />
        </g>
        {/* Center hub */}
        <circle cx="165" cy="198" r="11" fill="#0a0a0a" />
        <circle cx="165" cy="198" r="6"  fill="#3a3a3a" />
      </g>

      <g id="wheel-rear">
        <circle cx="615" cy="198" r="62" fill="#0e0e0e" />
        <circle cx="615" cy="198" r="54" fill="#1a1a1a" />
        <circle cx="615" cy="198" r="48" fill="url(#cdAlloy)" />
        <g stroke="#1a1a1a" strokeWidth="9" strokeLinecap="round" fill="none">
          <line x1="615" y1="152" x2="615" y2="244" />
          <line x1="569" y1="198" x2="661" y2="198" />
          <line x1="582" y1="165" x2="648" y2="231" />
          <line x1="582" y1="231" x2="648" y2="165" />
        </g>
        <circle cx="615" cy="198" r="11" fill="#0a0a0a" />
        <circle cx="615" cy="198" r="6"  fill="#3a3a3a" />
      </g>
    </svg>
  );
}
