import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const variants = cva("btn", {
  variants: {
    variant: {
      default: "primary",
      secondary: "secondary",
      ghost: "ghost",
      outline: "outlineBtn",
      buy: "buy",
      sell: "sell",
    },
    size: { default: "", icon: "square", sm: "small", lg: "large" },
  },
  defaultVariants: { variant: "default", size: "default" },
});
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof variants> {
  asChild?: boolean;
}
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const C = asChild ? Slot : "button";
    return <C className={cn(variants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";
