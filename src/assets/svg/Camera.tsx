/** 캠. off면 사선을 그어 꺼진 상태를 보여 줍니다. */
export default function Camera({ off = false }: { off?: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="1.75" y="4" width="9" height="8" rx="1.5" />
      <path d="M10.75 7l3.5-2v6l-3.5-2" />
      {off && <path d="M1.5 2.5l11 11" />}
    </svg>
  );
}
