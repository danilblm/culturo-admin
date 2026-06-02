import { useState } from 'react'

interface LogoProps {
  size?: number
  className?: string
}

export default function Logo({ size = 40, className = '' }: LogoProps) {
  const [errored, setErrored] = useState(false)

  // Fallback SVG (used if /logo.png is missing or fails to load)
  if (errored) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Culturo"
      >
        {/* C-shaped ring */}
        <path d="M 50 8 A 42 42 0 1 0 50 92 L 50 78 A 28 28 0 1 1 50 22 Z" fill="#2D5D4F" />
        {/* Globe */}
        <circle cx="50" cy="50" r="24" fill="#FAF7F0" />
        {/* Continents */}
        <path d="M 36 42 Q 40 38 44 40 Q 46 44 42 48 Q 38 50 36 46 Z" fill="#D4A24C" opacity="0.85" />
        <path d="M 52 38 Q 60 36 64 42 Q 62 48 56 50 Q 50 46 52 38 Z" fill="#D4A24C" opacity="0.85" />
        <path d="M 42 58 Q 50 56 56 60 Q 54 66 48 66 Q 42 64 42 58 Z" fill="#D4A24C" opacity="0.85" />
        {/* Leaf top right */}
        <path d="M 76 24 Q 82 20 86 26 Q 84 32 78 32 Q 74 30 76 24 Z" fill="#2D5D4F" />
        <path d="M 78 28 L 84 24" stroke="#1A3A31" strokeWidth="0.6" strokeLinecap="round" />
      </svg>
    )
  }

  return (
    <img
      src="/logo.png"
      alt="Culturo"
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: 'contain' }}
      className={className}
      onError={() => setErrored(true)}
    />
  )
}
