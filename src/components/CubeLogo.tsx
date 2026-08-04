import React from 'react';

export const CubeLogo: React.FC<{ className?: string }> = ({ className = "w-8 h-8" }) => {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Outer Hexagon */}
      <polygon
        points="100,15 173.2,57.3 173.2,142.7 100,185 26.8,142.7 26.8,57.3"
        stroke="#e3c374"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      {/* Inner Y Cube Edges */}
      <line x1="100" y1="185" x2="100" y2="100" stroke="#e3c374" strokeWidth="6" />
      <line x1="100" y1="100" x2="173.2" y2="57.3" stroke="#e3c374" strokeWidth="6" />
      <line x1="100" y1="100" x2="26.8" y2="57.3" stroke="#e3c374" strokeWidth="6" />
      {/* Z and V abstract geometric fill lines matching logo */}
      <path
        d="M 26.8 57.3 L 88 92.5 L 42 120 L 88 147 L 88 180"
        stroke="#e3c374"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 112 180 L 112 105 L 173.2 142.7"
        stroke="#e3c374"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="140" y1="80" x2="140" y2="160" stroke="#e3c374" strokeWidth="6" />
    </svg>
  );
};
