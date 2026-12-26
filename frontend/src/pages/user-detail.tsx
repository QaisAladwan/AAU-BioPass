import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useParams } from 'wouter';
import { ApiError, getUser, type User } from '@/lib/api';
import { BackLink } from '@/components/app-shell';

function errorText(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return 'The campus service could not be reached.';
}

export default function UserDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id || '';
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      setUser(await getUser(id));
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto max-w-[980px]">
      <BackLink href="/users" label="Back to identity registry" />
      {loading ? (
        <div className="space-y-4">
          <div className="h-36 rounded-2xl skeleton-shimmer" />
          <div className="h-64 rounded-xl skeleton-shimmer" />
        </div>
      ) : error ? (
        <div
          data-testid="status-user-detail-error"
          className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-800"
        >
          <div className="flex items-start gap-3">
            <AlertCircle size={19} />
            <div>
              <h1 className="font-extrabold">Could not open this record</h1>
              <p className="mt-1 text-xs leading-5">{error}</p>
              <button
                type="button"
                data-testid="button-retry-user-detail"
                onClick={() => void load()}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-700 px-3 py-2 text-xs font-bold text-white"
              >
                <RefreshCw size={13} /> Try again
              </button>
            </div>
          </div>
        </div>
      ) : user ? (
        <>
          <section className="rounded-2xl bg-[hsl(var(--sidebar))] p-6 text-white sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-300 text-xl font-extrabold text-slate-950">
                  {user.name.slice(0, 2).toUpperCase() || 'ID'}
                </div>
                <div>
                  <div className="mono-label text-teal-300">
                    Identity record / {user.id}
                  </div>
                  <h1
                    data-testid="text-user-detail-name"
                    className="mt-1 text-2xl font-extrabold tracking-[-0.04em]"
                  >
                    {user.name || 'Unnamed user'}
                  </h1>
                  <p className="mt-1 text-sm text-slate-300">
                    {user.email || 'No email registered'}
                  </p>
                </div>
              </div>
              <span
                data-testid="status-user-detail"
                className={`self-start rounded-full px-3 py-1.5 text-xs font-extrabold capitalize ${user.status.toLowerCase() === 'active' ? 'bg-emerald-300 text-emerald-950' : 'bg-white/10 text-slate-200'}`}
              >
                {user.status}
              </span>
            </div>
          </section>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-5">
              <div className="mono-label text-primary">Contact details</div>
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-3">
                  <Mail size={17} className="text-muted-foreground" />
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Email
                    </div>
                    <div
                      data-testid="text-user-detail-email"
                      className="mt-0.5 text-sm font-semibold"
                    >
                      {user.email || 'Not provided'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone size={17} className="text-muted-foreground" />
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Phone
                    </div>
                    <div
                      data-testid="text-user-detail-phone"
                      className="mt-0.5 text-sm font-semibold"
                    >
                      {user.phone || 'Not provided'}
                    </div>
                  </div>
                </div>
              </div>
            </section>
            <section className="rounded-xl border border-border bg-card p-5">
              <div className="mono-label text-primary">Access context</div>
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck size={17} className="text-muted-foreground" />
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Registry state
                    </div>
                    <div className="mt-0.5 text-sm font-semibold">
                      API record verified
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <UserRound size={22} className="mx-auto text-muted-foreground" />
          <p className="mt-3 text-sm font-bold">No user selected</p>
        </div>
      )}
    </div>
  );
}
