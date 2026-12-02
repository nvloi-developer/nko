import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/** Mockup v1.3.0 buttons: square, uppercase 13px/600 sans, brass primary with charcoal text. */
export const buttonVariants = cva('btn', {
  variants: {
    variant: {
      primary: 'btn-primary', // brass
      dark: 'btn-dark', // charcoal (cream in dark mode)
      cream: 'btn-cream', // on charcoal sections
      line: 'btn-line', // outline on charcoal
      outline: 'btn-out',
      danger: 'btn-danger',
    },
    size: { xs: 'btn-xs', sm: 'btn-sm', md: '', lg: 'btn-lg' },
    block: { true: 'w-full' },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, block, asChild, loading, disabled, children, type, ...props },
  ref,
) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      type={asChild ? undefined : (type ?? 'button')}
      {...props}
    >
      {asChild ? children : (<>{loading && <Loader2 className="i animate-spin" aria-hidden />}{children}</>)}
    </Comp>
  );
});
