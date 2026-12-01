import type { ReactNode, Ref } from 'react'

export interface IconTooltipButtonProps {
  label: string
  icon: ReactNode
  onClick?: () => void
  disabled?: boolean
  variant?: 'default' | 'primary' | 'subtle' | 'ghost'
  size?: 'sm' | 'md'
  tooltipSide?: 'top' | 'bottom'
  tooltipAlign?: 'center' | 'right' | 'left'
  buttonRef?: Ref<HTMLButtonElement>
}

const VARIANT_CLASS: Record<NonNullable<IconTooltipButtonProps['variant']>, string> = {
  primary:
    'bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900 border border-transparent',
  subtle:
    'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 active:bg-emerald-200',
  default:
    'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 hover:text-stone-900 active:bg-stone-200',
  ghost:
    'border border-transparent bg-transparent text-stone-600 hover:bg-stone-100 hover:text-stone-900 active:bg-stone-200',
}

const SIZE_CLASS: Record<NonNullable<IconTooltipButtonProps['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-10 w-10',
}

const SIDE_CLASS: Record<NonNullable<IconTooltipButtonProps['tooltipSide']>, string> = {
  top: 'bottom-full mb-1.5',
  bottom: 'top-full mt-1.5',
}

const ALIGN_CLASS: Record<NonNullable<IconTooltipButtonProps['tooltipAlign']>, string> = {
  center: 'left-1/2 -translate-x-1/2',
  right: 'right-0',
  left: 'left-0',
}

/**
 * Tombol ikon ringkas dengan aksesibilitas penuh (aria-label, title) serta tooltip custom
 * minimalis yang hanya tampil saat hover atau focus-visible tanpa menambah lebar scrollWidth.
 */
export function IconTooltipButton({
  label,
  icon,
  onClick,
  disabled = false,
  variant = 'default',
  size = 'sm',
  tooltipSide = 'top',
  tooltipAlign = 'right',
  buttonRef,
}: IconTooltipButtonProps) {
  return (
    <span className="relative inline-flex shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        title={label}
        onClick={onClick}
        disabled={disabled}
        className={`peer inline-flex items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-45 ${SIZE_CLASS[size]} ${VARIANT_CLASS[variant]}`}
      >
        {icon}
      </button>
      {!disabled && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-30 hidden rounded-md bg-stone-900 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-white shadow-sm peer-hover:block peer-focus-visible:block ${SIDE_CLASS[tooltipSide]} ${ALIGN_CLASS[tooltipAlign]}`}
        >
          {label}
        </span>
      )}
    </span>
  )
}
