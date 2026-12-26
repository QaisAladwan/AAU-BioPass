import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Server,
  Users,
  WifiOff,
} from 'lucide-react';
import { Link } from 'wouter';
import { ApiError, countResource, listUsers, type User } from '@/lib/api';

type Metric = {
  label: string;
  value: number | null;
  endpoint: string;
  icon: typeof Users;
  tone: string;
};

const metricDefinitions: Metric[] = [
  {
    label: 'Registered identities',
    value: null,
    endpoint: '/users',
    icon: Users,
    tone: 'teal',
  },
  {
    label: 'Auth attempts',
    value: null,
    endpoint: '/authentication-attempts',
    icon: CheckCircle2,
    tone: 'blue',
  },
  {
    label: 'Attendance records',
    value: null,
    endpoint: '/attendance',
    icon: Clock3,
    tone: 'amber',
  },
  {
    label: 'Queue tickets',
    value: null,
    endpoint: '/queue-tickets',
    icon: Activity,
    tone: 'rose',
  },
  {
    label: 'Books indexed',
    value: null,
    endpoint: '/books',
    icon: Server,
    tone: 'indigo',
  },
  {
    label: 'Facility passes',
    value: null,
    endpoint: '/facility-access',
    icon: ArrowUpRight,
    tone: 'green',
  },
  {
    label: 'Health prescriptions',
    value: null,
    endpoint: '/health/prescriptions',
    icon: CheckCircle2,
    tone: 'slate',
  },
];

function errorText(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return 'The campus service could not be reached.';
}

export default function Dashboard() {
  const [metrics, setMetrics] = useState(metricDefinitions);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setUsersError('');
    const userPromise = listUsers();
    const resourcePromises = metricDefinitions
      .slice(1)
      .map((metric) => countResource(metric.endpoint));
    const [userResult, ...resourceResults] = await Promise.allSettled([
      userPromise,
      ...resourcePromises,
    ]);

    if (userResult.status === 'fulfilled') setUsers(userResult.value);
    else setUsersError(errorText(userResult.reason));

    setMetrics(
      metricDefinitions.map((metric, index) => {
        if (index === 0)
          return {
            ...metric,
            value:
              userResult.status === 'fulfilled'
                ? userResult.value.length
                : null,
          };
        const resource = resourceResults[index - 1];
        return {
          ...metric,
          value: resource.status === 'fulfilled' ? resource.value : null,
        };
      }),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load, attempt]);

  return (
    <div className="mx-auto max-w-[1440px]">
      <section className="rise-in relative overflow-hidden rounded-2xl bg-[hsl(var(--sidebar))] px-5 py-7 text-white shadow-[0_12px_35px_rgba(22,45,70,0.13)] sm:px-8 sm:py-9">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border-[24px] border-teal-300/10" />
        <div className="absolute -bottom-28 right-20 h-52 w-52 rounded-full border-[18px] border-amber-300/10" />
        <div className="relative max-w-2xl">
          <div className="mono-label mb-3 text-teal-300">
            AAU / operations brief
          </div>
          <h1 className="serif-display text-3xl leading-tight sm:text-[42px]">
            Campus identity, at a glance.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
            A dependable working view for the teams keeping Amman Arab
            University moving. Counts below reflect the connected campus
            services.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/users"
              data-testid="link-dashboard-users"
              className="inline-flex items-center gap-2 rounded-lg bg-teal-300 px-3.5 py-2.5 text-xs font-extrabold text-slate-950 transition-transform hover:-translate-y-0.5"
            >
              Open identity registry <ArrowUpRight size={15} />
            </Link>
            <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Live API
              connection
            </span>
          </div>
        </div>
      </section>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div>
          <div className="mono-label text-primary">Operational pulse</div>
          <h2 className="mt-1 text-xl font-extrabold tracking-[-0.03em]">
            Connected service counts
          </h2>
        </div>
        <button
          type="button"
          data-testid="button-refresh-dashboard"
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
          onClick={() => setAttempt((value) => value + 1)}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />{' '}
          Refresh
        </button>
      </div>

      <section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <article
              key={metric.endpoint}
              data-testid={`card-metric-${index}`}
              className={`rise-in rounded-xl border border-border bg-card p-4 shadow-[0_4px_15px_rgba(22,45,70,0.035)] [animation-delay:${index * 45}ms]`}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${metric.tone === 'teal' ? 'bg-teal-50 text-teal-700' : metric.tone === 'amber' ? 'bg-amber-50 text-amber-700' : metric.tone === 'rose' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}
                >
                  <Icon size={17} />
                </span>
                <span className="mono-label text-muted-foreground">
                  {metric.endpoint}
                </span>
              </div>
              <div
                data-testid={`text-metric-value-${index}`}
                className="mt-5 text-2xl font-extrabold tracking-[-0.04em]"
              >
                {loading ? (
                  <span className="inline-block h-8 w-14 rounded-md skeleton-shimmer align-middle" />
                ) : metric.value === null ? (
                  <span className="text-base text-muted-foreground">
                    Unavailable
                  </span>
                ) : (
                  metric.value.toLocaleString()
                )}
              </div>
              <div className="mt-1 text-xs font-semibold text-muted-foreground">
                {metric.label}
              </div>
            </article>
          );
        })}
      </section>

      <section className="mt-8 grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="mono-label text-primary">Recent context</div>
              <h2 className="mt-1 text-lg font-extrabold tracking-[-0.03em]">
                Latest identity records
              </h2>
            </div>
            <Link
              href="/users"
              data-testid="link-view-all-users"
              className="text-xs font-bold text-primary hover:underline"
            >
              View registry
            </Link>
          </div>
          {usersError ? (
            <div
              data-testid="status-dashboard-users-error"
              className="mt-5 flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
            >
              <WifiOff size={17} className="mt-0.5 shrink-0" />
              <div>
                <div className="font-bold">Identity records unavailable</div>
                <p className="mt-1 text-xs leading-5">{usersError}</p>
              </div>
            </div>
          ) : loading ? (
            <div className="mt-5 space-y-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-12 rounded-lg skeleton-shimmer" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div
              data-testid="empty-dashboard-users"
              className="mt-5 rounded-lg border border-dashed border-border bg-muted/40 p-8 text-center"
            >
              <Users size={20} className="mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm font-bold">No identity records yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                New records will appear here after the first API response.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {users.slice(0, 5).map((user) => (
                <Link
                  href={`/users/${user.id}`}
                  key={String(user.id)}
                  data-testid={`row-dashboard-user-${user.id}`}
                  className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-muted/35"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[10px] font-extrabold text-teal-800">
                      {user.name.slice(0, 2).toUpperCase() || 'ID'}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">
                        {user.name || 'Unnamed user'}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {user.email || 'No email provided'}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-extrabold capitalize ${user.status.toLowerCase() === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
                  >
                    {user.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="soft-grid rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <Server size={16} className="text-primary" />
            <div className="mono-label text-primary">Connection notes</div>
          </div>
          <h2 className="mt-2 text-lg font-extrabold tracking-[-0.03em]">
            A truthful console
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Unavailable counts are kept visible instead of being estimated. This
            makes it clear which campus service needs attention before a
            decision is made.
          </p>
          <div className="mt-6 space-y-3 border-t border-border pt-4 text-xs">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 size={14} className="text-emerald-600" /> Identity
              registry is API-backed
            </div>
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle size={14} className="text-amber-600" /> Additional
              services can be connected next
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
