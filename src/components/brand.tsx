import Link from "next/link";
export function Mark() {
  return (
    <svg width="35" height="36" viewBox="0 0 36 36" aria-hidden>
      <path fill="#1445d7" d="M1 23 18 14 35 23 18 33Z" />
      <path
        fill="#568cff"
        stroke="var(--surface)"
        strokeWidth="2"
        d="M0 17 18 7 36 17 18 28Z"
      />
      <path
        fill="#2464ff"
        stroke="var(--surface)"
        strokeWidth="2"
        d="M0 10 18 0 36 10 18 21Z"
      />
    </svg>
  );
}
export function Brand() {
  return (
    <Link className="brand" href="/">
      <Mark />
      KnowledgeHub <span>AI</span>
    </Link>
  );
}
