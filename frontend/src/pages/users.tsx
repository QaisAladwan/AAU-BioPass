import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Filter,
  Plus,
  RefreshCw,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { Link } from 'wouter';
import { ApiError, createUser, listUsers, type User } from '@/lib/api';

const initialForm = {
  name: '',
  email: '',
  phone: '',
  status: 'active',
};

function errorText(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return 'The campus service could not be reached. Check the API connection and try again.';
}

function StatusPill({ value }: { value: string }) {
  const active = value.toLowerCase() === 'active';
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold capitalize ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
    >
      {value || 'unknown'}
    </span>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setUsers(await listUsers());
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const filteredUsers = useMemo(
    () =>
      users.filter((user) => {
        const haystack =
          `${user.name} ${user.email} ${user.phone}`.toLowerCase();
        return (
          haystack.includes(query.toLowerCase()) &&
          (status === 'all' || user.status.toLowerCase() === status)
        );
      }),
    [query, status, users],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.email.trim()) {
      setFormError('Name and email are required.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createUser({
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      setUsers((current) => [created, ...current]);
      setForm(initialForm);
      setDialogOpen(false);
      setNotice(`Identity ${created.name || 'record'} was added.`);
      window.setTimeout(() => setNotice(''), 4200);
    } catch (reason) {
      setFormError(errorText(reason));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mono-label text-primary">Identity registry</div>
          <h1 className="mt-1 text-3xl font-extrabold tracking-[-0.045em]">
            Users
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Manage the people and service identities recognized across campus
            workflows.
          </p>
        </div>
        <button
          type="button"
          data-testid="button-open-add-user"
          onClick={() => {
            setFormError('');
            setDialogOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground shadow-[0_6px_14px_hsl(var(--primary)/.18)] transition-transform hover:-translate-y-0.5"
        >
          <Plus size={16} /> Add user
        </button>
      </div>

      {notice && (
        <div
          data-testid="status-user-created"
          className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> {notice}
        </div>
      )}
      <section className="mt-7 rounded-xl border border-border bg-card shadow-[0_4px_15px_rgba(22,45,70,0.035)]">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
          <label className="relative flex min-w-0 flex-1 items-center">
            <Search
              size={16}
              className="absolute left-3 text-muted-foreground"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, email or phone"
              data-testid="input-search-users"
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </label>
          <label className="relative flex items-center">
            <Filter
              size={14}
              className="pointer-events-none absolute left-3 text-muted-foreground"
            />
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              data-testid="select-filter-users-status"
              className="h-10 min-w-[145px] appearance-none rounded-lg border border-input bg-background pl-8 pr-8 text-xs font-semibold outline-none focus:border-primary"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
            </select>
          </label>
          <button
            type="button"
            data-testid="button-refresh-users"
            onClick={() => void load()}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-input px-3 text-xs font-bold text-muted-foreground hover:border-primary/40 hover:text-primary"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />{' '}
            Refresh
          </button>
        </div>

        {error ? (
          <div
            data-testid="status-users-error"
            className="m-5 flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <div className="font-bold">Could not load users</div>
              <p className="mt-1 text-xs leading-5">{error}</p>
              <button
                type="button"
                data-testid="button-retry-users"
                onClick={() => void load()}
                className="mt-3 rounded-md bg-rose-700 px-3 py-2 text-xs font-bold text-white"
              >
                Try again
              </button>
            </div>
          </div>
        ) : loading ? (
          <div className="space-y-2 p-5">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-14 rounded-lg skeleton-shimmer" />
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div
            data-testid="empty-users"
            className="m-5 rounded-xl border border-dashed border-border bg-muted/30 px-5 py-14 text-center"
          >
            <UserRound size={24} className="mx-auto text-muted-foreground" />
            <h2 className="mt-3 text-sm font-extrabold">
              {users.length === 0
                ? 'No users connected yet'
                : 'No matching users'}
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
              {users.length === 0
                ? 'Once the API returns identity records, they will be managed here.'
                : 'Try a different search or clear the status filter.'}
            </p>
            {users.length === 0 && (
              <button
                type="button"
                data-testid="button-empty-add-user"
                onClick={() => setDialogOpen(true)}
                className="mt-4 text-xs font-extrabold text-primary hover:underline"
              >
                Add the first user
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead className="bg-muted/45">
                <tr className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="px-5 py-3 font-bold">Identity</th>
                  <th className="px-5 py-3 font-bold">Contact</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((user) => (
                  <tr
                    key={String(user.id)}
                    data-testid={`row-user-${user.id}`}
                    className="group transition-colors hover:bg-muted/35"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-[10px] font-extrabold text-teal-800">
                          {user.name.slice(0, 2).toUpperCase() || 'ID'}
                        </span>
                        <div>
                          <div className="text-sm font-bold">
                            {user.name || 'Unnamed user'}
                          </div>
                          <div className="mono-label mt-0.5 text-muted-foreground">
                            ID {user.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-xs font-semibold">
                        {user.email || '—'}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {user.phone || 'No phone'}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <StatusPill value={user.status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/users/${user.id}`}
                        data-testid={`link-user-detail-${user.id}`}
                        className="text-xs font-extrabold text-primary opacity-80 group-hover:opacity-100 hover:underline"
                      >
                        View record
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {dialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-user-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 sm:items-center sm:p-5"
        >
          <div className="w-full max-w-lg rounded-t-2xl border border-border bg-card p-5 shadow-2xl sm:rounded-2xl sm:p-7">
            <div className="flex items-start justify-between">
              <div>
                <div className="mono-label text-primary">New record</div>
                <h2
                  id="add-user-title"
                  className="mt-1 text-xl font-extrabold tracking-[-0.03em]"
                >
                  Add a user
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Create an identity record in the connected registry.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close add user form"
                data-testid="button-close-add-user"
                onClick={() => setDialogOpen(false)}
                className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-bold">
                  Full name
                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    data-testid="input-user-name"
                    className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </label>
                <label className="text-xs font-bold">
                  Email
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      setForm({ ...form, email: event.target.value })
                    }
                    data-testid="input-user-email"
                    className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-bold">
                  Phone
                  <input
                    value={form.phone}
                    onChange={(event) =>
                      setForm({ ...form, phone: event.target.value })
                    }
                    data-testid="input-user-phone"
                    className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </label>
              </div>
              <label className="block text-xs font-bold">
                Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value })
                  }
                  data-testid="select-user-status"
                  className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-primary"
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              {formError && (
                <div
                  data-testid="status-create-user-error"
                  className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800"
                >
                  {formError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  data-testid="button-cancel-add-user"
                  onClick={() => setDialogOpen(false)}
                  className="rounded-lg border border-input px-4 py-2.5 text-xs font-bold text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="button-submit-add-user"
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground disabled:cursor-wait disabled:opacity-60"
                >
                  {submitting && (
                    <RefreshCw size={14} className="animate-spin" />
                  )}{' '}
                  {submitting ? 'Saving…' : 'Create user'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
