import type { SVGProps } from 'react'

export function OutdentIcon(props: SVGProps<SVGSVGElement>) {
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
      aria-hidden="true"
      {...props}
    >
      <path d="M2.5 3h11M8 6.33h5.5M8 9.67h5.5M2.5 13h11M4.5 6l-2 2 2 2" />
    </svg>
  )
}
