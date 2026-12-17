"use client";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button-variants";
import { Swap } from "./swap";
import { useDelayedPending } from "./use-delayed-pending";

function Button({
  className,
  variant = "default",
  size = "default",
  pending = false,
  pendingLabel = "Saving…",
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** The action this button started is still running. */
    pending?: boolean;
    /** Shown in place of the label once the action takes over 300 ms. */
    pendingLabel?: string;
  }) {
  const showPending = useDelayedPending(pending);
  return (
    <ButtonPrimitive
      aria-busy={pending || undefined}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      <Swap swapKey={showPending ? "pending" : "idle"}>
        {showPending ? (
          <>
            <LoaderCircle aria-hidden="true" className="animate-spin" />
            {pendingLabel}
          </>
        ) : (
          children
        )}
      </Swap>
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
