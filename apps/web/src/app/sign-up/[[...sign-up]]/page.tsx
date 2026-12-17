import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { BrandLockup } from "@/components/brand-mark";
import { buttonVariants } from "@/components/ui/button-variants";

export default function SignUpPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-6 py-12 text-foreground">
        <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-sm">
          <BrandLockup />
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">
            Account setup is not connected yet
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Connect a Clerk development instance to enable account creation.
          </p>
          <Link
            className={buttonVariants({ size: "lg", className: "mt-6" })}
            href="/"
          >
            Back to preview
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-6 py-12">
      <div className="flex w-full max-w-md flex-col items-center gap-8">
        <BrandLockup />
        <SignUp />
      </div>
    </main>
  );
}
