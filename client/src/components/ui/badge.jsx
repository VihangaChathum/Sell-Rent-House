import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-white',
        forest: 'border-transparent bg-forest text-white',
        accent: 'border-primary/25 bg-mint text-forest',
        secondary: 'border-transparent bg-mint-soft text-forest',
        success: 'border-success/25 bg-mint text-success',
        warning: 'border-primary/30 bg-mint-soft text-forest',
        destructive: 'border-destructive/25 bg-red-50 text-destructive',
        outline: 'border-border text-forest bg-white',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
