import { Link } from 'wouter';
import { BadgeCheck } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[hsl(var(--background))] p-6">
      <div className="max-w-md text-center">
        <BadgeCheck size={34} className="mx-auto text-primary" />
        <div className="mono-label mt-5 text-primary">AAU-BioPass / 404</div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em]">
          This route is not mapped.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          The requested workspace does not exist in this console.
        </p>
        <Link
          href="/"
          data-testid="link-not-found-home"
          className="mt-6 inline-flex rounded-lg bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground"
        >
          Return to overview
        </Link>
      </div>
    </div>
  );
}
