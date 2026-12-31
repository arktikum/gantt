import type { SVGProps } from 'react'

export function ColumnsIcon(props: SVGProps<SVGSVGElement>) {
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
      <rect
        x="1.25"
        y="2.25"
        width="13.5"
        height="11.5"
        rx="2"
      />
      <path d="M1.25 6h13.5M5.75 6v7.75M10.25 6v7.75" />
    </svg>
  )
}
