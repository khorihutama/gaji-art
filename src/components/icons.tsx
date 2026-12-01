import type { SVGProps } from 'react'

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  strokeWidth?: number
}

const baseProps = (className?: string, strokeWidth = 1.75) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
  className: className ?? 'h-5 w-5',
})

/* --- Ikon Menu Navigasi --- */

export function HomeIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5" />
      <path d="M9.5 20.5v-6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v6" />
    </svg>
  )
}

export function UsersIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <circle cx="9" cy="8" r="3.25" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" />
      <path d="M15.5 5.5a2.75 2.75 0 0 1 0 5.25" />
      <path d="M17 13.75a4.5 4.5 0 0 1 3.5 4.4V19.5" />
    </svg>
  )
}

export function CalendarIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
      <path d="M3.5 10h17" />
      <path d="M8.5 14.5h2" />
      <path d="M13.5 14.5h2" />
    </svg>
  )
}

export function WalletIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-9Z" />
      <path d="M4 8.5h13a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1.5a2.5 2.5 0 0 1 0-5H20" />
      <circle cx="16" cy="13" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function ReceiptIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <path d="M5.5 4.5A1.5 1.5 0 0 1 7 3h10a1.5 1.5 0 0 1 1.5 1.5v16l-2.25-1.5L14 20.5 12 19l-2 1.5-2.25-1.5L5.5 20.5v-16Z" />
      <path d="M9 8.5h6" />
      <path d="M9 12.5h6" />
      <path d="M9 16h3.5" />
    </svg>
  )
}

export function SlidersIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <path d="M4 7h4" />
      <path d="M12 7h8" />
      <circle cx="10" cy="7" r="2" />
      <path d="M4 12h10" />
      <path d="M18 12h2" />
      <circle cx="16" cy="12" r="2" />
      <path d="M4 17h2" />
      <path d="M10 17h10" />
      <circle cx="8" cy="17" r="2" />
    </svg>
  )
}

/* --- Ikon Aksi Ekspor & Modal --- */

export function ScanIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <path d="M4 8.5V6a2 2 0 0 1 2-2h2.5" />
      <path d="M15.5 4H18a2 2 0 0 1 2 2v2.5" />
      <path d="M20 15.5V18a2 2 0 0 1-2 2h-2.5" />
      <path d="M8.5 20H6a2 2 0 0 1-2-2v-2.5" />
      <rect x="8.5" y="8.5" width="7" height="7" rx="1.25" />
    </svg>
  )
}

export function CopyIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
    </svg>
  )
}

export function CheckIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

export function ImageDownIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <path d="M12.5 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5.5" />
      <circle cx="9" cy="9.5" r="1.25" />
      <path d="M4.5 16.5l4-4 3 3 2.5-2.5 5.5 5" />
      <path d="M18 3.5v6" />
      <path d="M15.5 7l2.5 2.5L20.5 7" />
    </svg>
  )
}

export function PrinterIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <path d="M7 9V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V9" />
      <rect x="3.5" y="9" width="17" height="8" rx="2" />
      <path d="M7 14.5h10v5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5v-5Z" />
      <circle cx="17" cy="12" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function ShareIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <circle cx="18" cy="5.5" r="2.25" />
      <circle cx="6" cy="12" r="2.25" />
      <circle cx="18" cy="18.5" r="2.25" />
      <path d="M8.1 10.9l7.8-4.3" />
      <path d="M8.1 13.1l7.8 4.3" />
    </svg>
  )
}

export function CloseIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg {...baseProps(className, strokeWidth)} {...rest}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  )
}

export function LoaderIcon({ className, strokeWidth, ...rest }: IconProps) {
  return (
    <svg
      {...baseProps(
        `${className ?? 'h-4 w-4'} animate-spin motion-reduce:animate-none`,
        strokeWidth,
      )}
      {...rest}
    >
      <path d="M12 3a9 9 0 1 0 9 9" />
    </svg>
  )
}
