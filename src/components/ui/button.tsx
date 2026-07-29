import * as React from 'react'
import { cn } from '@/lib/utils'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'success'
  size?: 'sm' | 'md' | 'lg' | 'icon'
}

const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
  default: 'bg-[#0A6ED1] text-white hover:bg-[#0854A0] shadow-sm',
  secondary: 'bg-[#1F2937] text-white hover:bg-[#111827]',
  ghost: 'bg-transparent text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937]',
  outline: 'border border-[#E5E7EB] bg-white text-[#1F2937] hover:bg-[#F9FAFB]',
  danger: 'bg-[#D32F2F] text-white hover:bg-[#B71C1C]',
  success: 'bg-[#4CAF50] text-white hover:bg-[#43A047]',
}

const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg',
  md: 'h-9 px-4 text-sm rounded-xl',
  lg: 'h-11 px-5 text-sm rounded-xl',
  icon: 'h-9 w-9 rounded-xl',
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'md', ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200',
        'disabled:pointer-events-none disabled:opacity-40',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A6ED1]/30',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  ),
)
Button.displayName = 'Button'
