import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { twMerge } from "tailwind-merge";
import type { ComponentProps } from "react";
const variants = cva(
  "inline-flex items-center justify-center gap-2 disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "primary",
        ghost: "rounded-full px-3",
        destructive: "danger",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
export function Button({
  variant,
  asChild = false,
  className,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      data-slot="button"
      className={twMerge(variants({ variant }), className)}
      {...props}
    />
  );
}
