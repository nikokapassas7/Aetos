import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { BrandLockup } from "@/components/brand-mark";
import { buttonVariants } from "@/components/ui/button-variants";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-6 py-12 text-foreground">
        <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-sm">
          <BrandLockup />
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">
            Sign-in is not connected yet
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The sign-in screen is ready. Connect a Clerk development instance
            and its Convex issuer to enable customer accounts. No customer
            records are available until sign-in and firm access are configured.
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
        <SignIn initialValues={await devInitialValues(searchParams)} />
      </div>
    </main>
  );
}

// Development only: the test-profile switcher hands over the email when an
// account needs an extra sign-in step, so the form opens pre-filled.
async function devInitialValues(
  searchParams: Promise<Record<string, string | string[] | undefined>>,
) {
  if (process.env.NODE_ENV !== "development") return undefined;
  const email = (await searchParams).email;
  return typeof email === "string" ? { emailAddress: email } : undefined;
}
