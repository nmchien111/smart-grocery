import React from "react";

const MIN = 15;
const MAX = 30;

// Mốc trùng với getBmiCategory (chuẩn châu Á)
const segments = [
  { from: MIN, to: 18.5, color: "#93c5fd" },
  { from: 18.5, to: 23, color: "#a3c97a" },
  { from: 23, to: 25, color: "#f5c288" },
  { from: 25, to: MAX, color: "#e07a7a" },
];

const point = (value: number, radius: number) => {
  const angle = Math.PI * (1 - (Math.min(MAX, Math.max(MIN, value)) - MIN) / (MAX - MIN));
  return `${100 + radius * Math.cos(angle)} ${100 - radius * Math.sin(angle)}`;
};

export const BmiGauge: React.FC<{ bmi: number | null }> = ({ bmi }) => (
  <svg viewBox="0 0 200 110" className="w-full max-w-[180px]" aria-hidden="true">
    {segments.map((segment) => (
      <path
        key={segment.from}
        d={`M ${point(segment.from, 80)} A 80 80 0 0 1 ${point(segment.to - 0.15, 80)}`}
        fill="none"
        stroke={segment.color}
        strokeWidth={22}
      />
    ))}
    {bmi !== null && (
      <>
        <path d={`M 100 100 L ${point(bmi, 64)}`} stroke="#94a3b8" strokeWidth={5} strokeLinecap="round" />
        <circle cx={100} cy={100} r={8} fill="#94a3b8" />
      </>
    )}
  </svg>
);
