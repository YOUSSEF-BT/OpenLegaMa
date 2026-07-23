"use client";

export function BalanceLogo({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="48" cy="48" r="42" stroke="currentColor" strokeOpacity="0.14" />
      <circle cx="48" cy="18" r="4" fill="currentColor" fillOpacity="0.2" />
      <path
        d="M48 22V67"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M23 27H73"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M33 27L20 49H46L33 27Z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M63 27L50 49H76L63 27Z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M28 57C30.4 60.2 34 62 38 62C42 62 45.6 60.2 48 57"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      <path
        d="M48 57C50.4 60.2 54 62 58 62C62 62 65.6 60.2 68 57"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      <path
        d="M38 74H58"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M32 80H64"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
    </svg>
  );
}
