interface VianaLogoProps {
  className?: string;
}

// VIANA lightning-bolt mark: green bolt behind, blue bolt in front.
export default function VianaLogo({ className }: VianaLogoProps) {
  return (
    <svg
      viewBox="0 2 57 61"
      className={className}
      role="img"
      aria-label="Logo VIANA"
    >
      <path
        d="M40 3 L35 21 L55 21 L43 33 L24 30 L30 12 Z"
        fill="#ABEE55"
        strokeLinejoin="round"
      />
      <path
        d="M29 12 L24 29 L44 29 L35 40 L17 62 L20 40 L2 40 Z"
        fill="#2E85FC"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinejoin="round"
        paintOrder="stroke"
      />
    </svg>
  );
}
