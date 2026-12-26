import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileClock,
  HeartPulse,
  KeyRound,
  Library,
  LockKeyhole,
  Plus,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Users,
  WifiOff,
} from 'lucide-react';
import { Link } from 'wouter';
import {
  apiErrorMessage,
  assignRole,
  attendanceCheckIn,
  authenticate,
  borrowBook,
  callNextQueueTicket,
  createBook,
  createCourse,
  createFacilityAccess,
  createFingerprint,
  createPrescription,
  createQueueTicket,
  createRfid,
  createRole,
  dispensePrescription,
  healthCheckIn,
  listAttendance,
  listAuthenticationAttempts,
  listBooks,
  listCourses,
  listFacilityAccess,
  listLibraryTransactions,
  listUserLibraryTransactions,
  listPrescriptions,
  listQueueTickets,
  listUserQueueTickets,
  listRfid,
  listRoles,
  listUsers,
  listUserFacilityAccess,
  listFingerprints,
  listAttendanceByCourse,
  returnBook,
  type ApiRecord,
  type Role,
  updateMedicalRecord,
  updateQueueTicketStatus,
} from '@/lib/api';

type NoticeState = { type: 'success' | 'error'; message: string } | null;

function fieldValue(record: ApiRecord, keys: string[], fallback = '—'): string {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && String(value) !== '')
      return String(value);
  }
  return fallback;
}

function recordId(
  record: ApiRecord,
  keys = [
    'id',
    'user_id',
    'role_id',
    'ticket_id',
    'book_id',
    'course_id',
    'trans_id',
    'prescription_id',
    'medical_record_id',
  ],
): string {
  return fieldValue(record, keys, '');
}

function isSuccessful(record: ApiRecord): boolean {
  const value =
    record.success ??
    record.status ??
    record.result ??
    record.access_granted ??
    record.authenticated;
  if (typeof value === 'boolean') return value;
  if (value === undefined || value === null || value === '') return true;
  return [
    'success',
    'successful',
    'granted',
    'authenticated',
    'allowed',
    'recorded',
    'dispensed',
  ].includes(String(value).toLowerCase());
}

function RecordStatus({ value }: { value: string }) {
  const normalized = value.toLowerCase();
  const tone =
    normalized.includes('fail') ||
    normalized.includes('cancel') ||
    normalized.includes('denied') ||
    normalized.includes('error')
      ? 'bg-rose-50 text-rose-700'
      : normalized.includes('wait') || normalized.includes('pending')
        ? 'bg-amber-50 text-amber-700'
        : normalized.includes('call') || normalized.includes('process')
          ? 'bg-sky-50 text-sky-700'
          : 'bg-emerald-50 text-emerald-700';
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold capitalize ${tone}`}
    >
      {value || 'unknown'}
    </span>
  );
}

function PageHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: typeof Users;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <div className="mono-label text-primary">{eyebrow}</div>
        <h1 className="mt-1 text-3xl font-extrabold tracking-[-0.045em]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="hidden h-12 w-12 items-center justify-center rounded-2xl bg-[hsl(var(--sidebar))] text-teal-300 sm:flex">
        <Icon size={21} />
      </div>
    </div>
  );
}

function Notice({ notice }: { notice: NoticeState }) {
  if (!notice) return null;
  const success = notice.type === 'success';
  return (
    <div
      className={`mt-5 flex items-start gap-2 rounded-lg border px-4 py-3 text-xs font-semibold ${success ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}
    >
      {success ? (
        <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
      ) : (
        <WifiOff size={15} className="mt-0.5 shrink-0" />
      )}
      <span>{notice.message}</span>
    </div>
  );
}

function Panel({
  title,
  eyebrow,
  children,
  action,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card shadow-[0_4px_15px_rgba(22,45,70,0.035)]">
      <div className="flex items-start justify-between gap-4 border-b border-border p-5">
        <div>
          <div className="mono-label text-primary">
            {eyebrow || 'Connected service'}
          </div>
          <h2 className="mt-1 text-lg font-extrabold tracking-[-0.03em]">
            {title}
          </h2>
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  required = false,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block text-xs font-bold">
      {label}
      <input
        required={required}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
      />
    </label>
  );
}

function AreaField({
  label,
  value,
  onChange,
  required = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block text-xs font-bold">
      {label}
      <textarea
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1.5 min-h-24 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  children,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label className="block text-xs font-bold">
      {label}
      <select
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
      >
        {children}
      </select>
    </label>
  );
}

function SubmitButton({
  children,
  pending,
}: {
  children: ReactNode;
  pending: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground shadow-[0_6px_14px_hsl(var(--primary)/.18)] disabled:cursor-wait disabled:opacity-60"
    >
      {pending && <RefreshCw size={14} className="animate-spin" />}
      {pending ? 'Saving…' : children}
    </button>
  );
}

function RefreshButton({
  onClick,
  loading,
}: {
  onClick: () => void;
  loading: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-xs font-bold text-muted-foreground hover:border-primary/40 hover:text-primary"
    >
      <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
    </button>
  );
}

function LoadingRows({ columns = 4 }: { columns?: number }) {
  return (
    <div className="space-y-2">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }, (_, index) => (
            <div key={index} className="h-9 rounded-lg skeleton-shimmer" />
          ))}
        </div>
      ))}
    </div>
  );
}

function Table({
  columns,
  rows,
  empty = 'No records returned by the API.',
}: {
  columns: string[];
  rows: ReactNode[][];
  empty?: string;
}) {
  if (rows.length === 0)
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/30 px-5 py-12 text-center text-xs font-semibold text-muted-foreground">
        {empty}
      </div>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-left">
        <thead className="bg-muted/45">
          <tr className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
            {columns.map((column) => (
              <th key={column} className="px-4 py-3 font-bold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, index) => (
            <tr key={index} className="transition-colors hover:bg-muted/35">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-4 py-3 text-xs font-semibold">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DataState({
  loading,
  error,
  onRetry,
  children,
}: {
  loading: boolean;
  error: string;
  onRetry: () => void;
  children: ReactNode;
}) {
  if (loading) return <LoadingRows />;
  if (error)
    return (
      <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        <WifiOff size={17} className="mt-0.5 shrink-0" />
        <div>
          <div className="font-bold">Could not load records</div>
          <p className="mt-1 text-xs leading-5">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-md bg-rose-700 px-3 py-2 text-xs font-bold text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  return <>{children}</>;
}

function resultNotice(record: ApiRecord, successMessage: string): NoticeState {
  return {
    type: isSuccessful(record) === false ? 'error' : 'success',
    message:
      isSuccessful(record) === false
        ? fieldValue(
            record,
            ['message', 'detail', 'error', 'result'],
            'The API rejected the request.',
          )
        : successMessage,
  };
}

export function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [users, setUsers] = useState<Awaited<ReturnType<typeof listUsers>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<NoticeState>(null);
  const [roleForm, setRoleForm] = useState({ name: '', description: '' });
  const [assignForm, setAssignForm] = useState({ user_id: '', role_id: '' });
  const [pending, setPending] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [roleRows, userRows] = await Promise.all([
        listRoles(),
        listUsers(),
      ]);
      setRoles(roleRows);
      setUsers(userRows);
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function submitRole(event: FormEvent) {
    event.preventDefault();
    setPending('role');
    setNotice(null);
    try {
      await createRole(roleForm);
      setRoleForm({ name: '', description: '' });
      setNotice({ type: 'success', message: 'Role created successfully.' });
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  async function submitAssignment(event: FormEvent) {
    event.preventDefault();
    setPending('assign');
    setNotice(null);
    try {
      await assignRole(assignForm);
      setNotice({ type: 'success', message: 'Role assigned successfully.' });
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        eyebrow="Governance / roles"
        title="Roles & permissions"
        description="Create campus roles and assign them to the identities returned by the connected registry."
        icon={ShieldCheck}
      />
      <Notice notice={notice} />
      <div className="mt-7 grid gap-5 xl:grid-cols-2">
        <Panel title="Create role" eyebrow="Role management">
          <form onSubmit={submitRole} className="space-y-4">
            <Field
              label="Name"
              value={roleForm.name}
              onChange={(value) => setRoleForm({ ...roleForm, name: value })}
              required
            />
            <AreaField
              label="Description"
              value={roleForm.description}
              onChange={(value) =>
                setRoleForm({ ...roleForm, description: value })
              }
              required
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'role'}>
                Create role
              </SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel title="Assign role to user" eyebrow="User access">
          <form onSubmit={submitAssignment} className="space-y-4">
            <SelectField
              label="User"
              value={assignForm.user_id}
              onChange={(value) =>
                setAssignForm({ ...assignForm, user_id: value })
              }
              required
            >
              <option value="">Select a user</option>
              {users.map((user) => (
                <option key={String(user.id)} value={String(user.id)}>
                  {user.name} · {user.email}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Role"
              value={assignForm.role_id}
              onChange={(value) =>
                setAssignForm({ ...assignForm, role_id: value })
              }
              required
            >
              <option value="">Select a role</option>
              {roles.map((role) => (
                <option key={String(role.id)} value={String(role.id)}>
                  {role.name}
                </option>
              ))}
            </SelectField>
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'assign'}>
                Assign role
              </SubmitButton>
            </div>
          </form>
        </Panel>
      </div>
      <div className="mt-5">
        <Panel
          title="Available roles"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={['Role ID', 'Name', 'Description']}
              rows={roles.map((role) => [
                recordId(role),
                role.name || 'Unnamed role',
                role.description || '—',
              ])}
              empty="No roles returned by the API."
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}

function BiometricFields({
  fingerprint,
  rfid,
  onFingerprint,
  onRfid,
}: {
  fingerprint: string;
  rfid: string;
  onFingerprint: (value: string) => void;
  onRfid: (value: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        label="Fingerprint template"
        value={fingerprint}
        onChange={onFingerprint}
        placeholder="Test template hash"
      />
      <Field
        label="RFID UID"
        value={rfid}
        onChange={onRfid}
        placeholder="Fallback UID"
      />
    </div>
  );
}
export function AuthenticationPage() {
  const [attempts, setAttempts] = useState<ApiRecord[]>([]);
  const [form, setForm] = useState({
    fingerprint_template: '',
    rfid_uid: '',
    service_id: '',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<NoticeState>(null);
  const [result, setResult] = useState<ApiRecord | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setAttempts(await listAuthenticationAttempts());
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setNotice(null);

    try {
      const payload = {
        fingerprint_template: form.fingerprint_template.trim() || null,

        rfid_uid: form.rfid_uid.trim() || null,

        service_id: form.service_id.trim() ? Number(form.service_id) : null,
      };

      const response = await authenticate(payload);

      setResult(response);

      setNotice(resultNotice(response, 'Authentication request completed.'));

      await load();
    } catch (reason) {
      setNotice({
        type: 'error',
        message: apiErrorMessage(reason),
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        eyebrow="Identity / authentication"
        title="Authentication"
        description="Verify identity with fingerprint first and RFID as the fallback method for campus services."
        icon={LockKeyhole}
      />

      <Notice notice={notice} />

      <div className="mt-7 grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <Panel title="Run authentication" eyebrow="Fingerprint first">
          <form onSubmit={submit} className="space-y-4">
            <Field
              label="Fingerprint template"
              value={form.fingerprint_template}
              onChange={(value) =>
                setForm({
                  ...form,
                  fingerprint_template: value,
                })
              }
              placeholder="Test template value"
            />

            <Field
              label="RFID UID"
              value={form.rfid_uid}
              onChange={(value) =>
                setForm({
                  ...form,
                  rfid_uid: value,
                })
              }
              placeholder="Optional fallback UID"
            />

            <Field
              label="Service ID"
              value={form.service_id}
              onChange={(value) =>
                setForm({
                  ...form,
                  service_id: value,
                })
              }
              placeholder="Target service identifier"
            />

            <div className="flex justify-end">
              <SubmitButton pending={pending}>Authenticate</SubmitButton>
            </div>
          </form>

          {result && (
            <div
              className={`mt-5 rounded-xl border p-4 ${
                isSuccessful(result)
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-extrabold">
                {isSuccessful(result) ? (
                  <CheckCircle2 size={17} />
                ) : (
                  <WifiOff size={17} />
                )}

                {isSuccessful(result)
                  ? 'Authentication successful'
                  : 'Authentication failed'}
              </div>

              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  User ID: <strong>{fieldValue(result, ['user_id'])}</strong>
                </div>

                <div>
                  User name:{' '}
                  <strong>{fieldValue(result, ['user_name', 'name'])}</strong>
                </div>

                <div>
                  Method:{' '}
                  <strong>
                    {fieldValue(result, ['method', 'authentication_method'])}
                  </strong>
                </div>

                <div>
                  RFID fallback:{' '}
                  <strong>
                    {fieldValue(result, [
                      'rfid_fallback_used',
                      'fallback_used',
                    ])}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </Panel>

        <Panel
          title="Authentication attempts"
          eyebrow="Live audit trail"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={['Attempt', 'User', 'Method', 'Result', 'Timestamp']}
              rows={attempts.map((row) => [
                recordId(row, ['attempt_id', 'id']),

                fieldValue(row, ['user_id']),

                fieldValue(row, ['method', 'authentication_method']),

                <RecordStatus
                  key="status"
                  value={fieldValue(row, ['result', 'status'])}
                />,

                fieldValue(row, ['timestamp', 'created_at']),
              ])}
              empty="No authentication attempts returned by the API."
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}
export function AuditLogsPage() {
  const [rows, setRows] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await listAuthenticationAttempts());
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        eyebrow="Governance / audit"
        title="Audit logs"
        description="Review authentication attempts returned by the API as the system activity record."
        icon={FileClock}
      />
      <div className="mt-7">
        <Panel
          title="Authentication activity"
          eyebrow="API-backed audit records"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={['Attempt', 'User', 'Method', 'Result', 'Timestamp']}
              rows={rows.map((row) => [
                recordId(row, ['attempt_id', 'id']),
                fieldValue(row, ['user_id']),
                fieldValue(row, ['method', 'authentication_method']),
                <RecordStatus
                  key="status"
                  value={fieldValue(row, ['result', 'status'])}
                />,
                fieldValue(row, ['timestamp', 'created_at']),
              ])}
              empty="No audit records returned by /authentication-attempts."
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}

export function AttendancePage() {
  const [courses, setCourses] = useState<ApiRecord[]>([]);
  const [attendance, setAttendance] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pending, setPending] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [courseForm, setCourseForm] = useState({
    name: '',
    instructor_id: '',
    schedule: '',
  });
  const [checkIn, setCheckIn] = useState({
    course_id: '',
    fingerprint_template: '',
    rfid_uid: '',
  });
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [courseRows, attendanceRows] = await Promise.all([
        listCourses(),
        listAttendance(),
      ]);
      setCourses(courseRows);
      setAttendance(attendanceRows);
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function create(event: FormEvent) {
    event.preventDefault();
    setPending('course');
    setNotice(null);
    try {
      await createCourse(courseForm);
      setCourseForm({ name: '', instructor_id: '', schedule: '' });
      setNotice({ type: 'success', message: 'Course created successfully.' });
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  async function check(event: FormEvent) {
    event.preventDefault();
    setPending('checkin');
    setNotice(null);
    try {
      const response = await attendanceCheckIn(checkIn);
      setNotice(resultNotice(response, 'Attendance recorded successfully.'));
      setCheckIn({ ...checkIn, fingerprint_template: '', rfid_uid: '' });
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  async function filterByCourse() {
    if (!courseFilter.trim()) {
      await load();
      return;
    }
    setLoading(true);
    setError('');
    try {
      setAttendance(await listAttendanceByCourse(courseFilter.trim()));
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        eyebrow="Operations / attendance"
        title="Attendance"
        description="Create courses, verify student identity, and review attendance records returned by the campus API."
        icon={ClipboardCheck}
      />
      <Notice notice={notice} />
      <div className="mt-7 grid gap-5 xl:grid-cols-2">
        <Panel title="Create course" eyebrow="Course management">
          <form onSubmit={create} className="space-y-4">
            <Field
              label="Course name"
              value={courseForm.name}
              onChange={(value) =>
                setCourseForm({ ...courseForm, name: value })
              }
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Instructor ID"
                value={courseForm.instructor_id}
                onChange={(value) =>
                  setCourseForm({ ...courseForm, instructor_id: value })
                }
                required
              />
              <Field
                label="Schedule"
                value={courseForm.schedule}
                onChange={(value) =>
                  setCourseForm({ ...courseForm, schedule: value })
                }
                required
              />
            </div>
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'course'}>
                Create course
              </SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel title="Student check-in" eyebrow="Fingerprint first">
          <form onSubmit={check} className="space-y-4">
            <SelectField
              label="Course"
              value={checkIn.course_id}
              onChange={(value) => setCheckIn({ ...checkIn, course_id: value })}
              required
            >
              <option value="">Select a course</option>
              {courses.map((course) => (
                <option
                  key={recordId(course, ['course_id', 'id'])}
                  value={recordId(course, ['course_id', 'id'])}
                >
                  {fieldValue(course, ['name', 'course_name'])}
                </option>
              ))}
            </SelectField>
            <BiometricFields
              fingerprint={checkIn.fingerprint_template}
              rfid={checkIn.rfid_uid}
              onFingerprint={(value) =>
                setCheckIn({ ...checkIn, fingerprint_template: value })
              }
              onRfid={(value) => setCheckIn({ ...checkIn, rfid_uid: value })}
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'checkin'}>
                Record attendance
              </SubmitButton>
            </div>
          </form>
        </Panel>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <Panel
          title="Courses"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={['Course ID', 'Name', 'Instructor', 'Schedule']}
              rows={courses.map((course) => [
                recordId(course, ['course_id', 'id']),
                fieldValue(course, ['name', 'course_name']),
                fieldValue(course, ['instructor_id']),
                fieldValue(course, ['schedule']),
              ])}
              empty="No courses returned by the API."
            />
          </DataState>
        </Panel>
        <Panel title="Attendance records" eyebrow="Reports">
          <div className="mb-4 flex gap-2">
            <Field
              label="Filter by course ID"
              value={courseFilter}
              onChange={setCourseFilter}
              placeholder="Optional course ID"
            />
            <button
              type="button"
              onClick={() => void filterByCourse()}
              className="mt-[22px] rounded-lg border border-input px-3 text-xs font-bold text-muted-foreground hover:border-primary/40 hover:text-primary"
            >
              Apply
            </button>
          </div>
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={[
                'Attendance',
                'Student',
                'Course',
                'Status',
                'Timestamp',
              ]}
              rows={attendance.map((row) => [
                recordId(row, ['attendance_id', 'id']),
                fieldValue(row, ['student_user_id', 'user_id']),
                fieldValue(row, ['course_id']),
                <RecordStatus
                  key="status"
                  value={fieldValue(row, ['status', 'result'])}
                />,
                fieldValue(row, ['timestamp', 'created_at']),
              ])}
              empty="No attendance records returned by the API."
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}

export function QueuePage() {
  const [tickets, setTickets] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pending, setPending] = useState('');
  const [form, setForm] = useState({
    office: '',
    fingerprint_template: '',
    rfid_uid: '',
  });
  const [callOffice, setCallOffice] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTickets(await listQueueTickets());
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function create(event: FormEvent) {
    event.preventDefault();
    setPending('create');
    setNotice(null);
    try {
      await createQueueTicket(form);
      setNotice({
        type: 'success',
        message: 'Queue ticket generated successfully.',
      });
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  async function callNext(event: FormEvent) {
    event.preventDefault();
    setPending('call');
    setNotice(null);
    try {
      const response = await callNextQueueTicket(callOffice);
      setNotice(resultNotice(response, 'The next waiting ticket was called.'));
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  async function update(ticketId: string, status: string) {
    setPending(ticketId);
    setNotice(null);
    try {
      await updateQueueTicketStatus(ticketId, status);
      setNotice({
        type: 'success',
        message: 'Ticket status updated successfully.',
      });
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  async function loadForUser() {
    if (!userFilter.trim()) {
      await load();
      return;
    }
    setLoading(true);
    setError('');
    try {
      setTickets(await listUserQueueTickets(userFilter.trim()));
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        eyebrow="Operations / service queue"
        title="Service queue"
        description="Generate identity-verified tickets, call the next student, and update queue status through the API."
        icon={Activity}
      />
      <Notice notice={notice} />
      <div className="mt-7 grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <Panel title="Generate queue ticket" eyebrow="Initial status: Waiting">
          <form onSubmit={create} className="space-y-4">
            <Field
              label="Office"
              value={form.office}
              onChange={(value) => setForm({ ...form, office: value })}
              required
            />
            <BiometricFields
              fingerprint={form.fingerprint_template}
              rfid={form.rfid_uid}
              onFingerprint={(value) =>
                setForm({ ...form, fingerprint_template: value })
              }
              onRfid={(value) => setForm({ ...form, rfid_uid: value })}
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'create'}>
                Generate ticket
              </SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel title="Call next student" eyebrow="Oldest waiting ticket">
          <form onSubmit={callNext} className="space-y-4">
            <Field
              label="Office"
              value={callOffice}
              onChange={setCallOffice}
              required
              placeholder="Office queue to call"
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'call'}>
                Call next
              </SubmitButton>
            </div>
          </form>
        </Panel>
      </div>
      <div className="mt-5">
        <Panel
          title="All tickets"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field
                label="View tickets for user ID"
                value={userFilter}
                onChange={setUserFilter}
                placeholder="Optional user ID"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadForUser()}
              className="h-10 rounded-lg border border-input px-3 text-xs font-bold text-muted-foreground hover:border-primary/40 hover:text-primary"
            >
              Load user tickets
            </button>
          </div>
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={[
                'Ticket',
                'User',
                'Office',
                'Status',
                'Created',
                'Update',
              ]}
              rows={tickets.map((ticket) => {
                const id = recordId(ticket, ['ticket_id', 'id']);
                const status = fieldValue(ticket, ['status'], 'Waiting');
                return [
                  id,
                  fieldValue(ticket, ['user_id']),
                  fieldValue(ticket, ['office']),
                  <RecordStatus key="status" value={status} />,
                  fieldValue(ticket, ['timestamp', 'created_at']),
                  <select
                    key="update"
                    value={status}
                    disabled={pending === id}
                    onChange={(event) => void update(id, event.target.value)}
                    className="h-8 rounded-md border border-input bg-background px-2 text-[11px] font-bold"
                  >
                    <option>Waiting</option>
                    <option>Called</option>
                    <option>Completed</option>
                    <option>Cancelled</option>
                  </select>,
                ];
              })}
              empty="No queue tickets returned by the API."
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}

export function LibraryPage() {
  const [books, setBooks] = useState<ApiRecord[]>([]);
  const [transactions, setTransactions] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pending, setPending] = useState('');
  const [book, setBook] = useState({
    title: '',
    author: '',
    status: 'Available',
  });
  const [borrow, setBorrow] = useState({
    book_id: '',
    fingerprint_template: '',
    rfid_uid: '',
  });
  const [userFilter, setUserFilter] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bookRows, transactionRows] = await Promise.all([
        listBooks(),
        listLibraryTransactions(),
      ]);
      setBooks(bookRows);
      setTransactions(transactionRows);
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function addBook(event: FormEvent) {
    event.preventDefault();
    setPending('book');
    setNotice(null);
    try {
      await createBook(book);
      setBook({ title: '', author: '', status: 'Available' });
      setNotice({ type: 'success', message: 'Book added successfully.' });
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  async function borrowIt(event: FormEvent) {
    event.preventDefault();
    setPending('borrow');
    setNotice(null);
    try {
      const response = await borrowBook(borrow);
      setNotice(resultNotice(response, 'Book borrowed successfully.'));
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  async function returnIt(id: string) {
    setPending(id);
    setNotice(null);
    try {
      await returnBook(id);
      setNotice({ type: 'success', message: 'Book returned successfully.' });
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  async function loadForUser() {
    if (!userFilter.trim()) {
      await load();
      return;
    }
    setLoading(true);
    setError('');
    try {
      setTransactions(await listUserLibraryTransactions(userFilter.trim()));
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        eyebrow="Campus services / library"
        title="Library"
        description="Manage the book catalogue, identity-verified borrowing, returns, and transaction history."
        icon={Library}
      />
      <Notice notice={notice} />
      <div className="mt-7 grid gap-5 xl:grid-cols-2">
        <Panel title="Add book" eyebrow="Book catalogue">
          <form onSubmit={addBook} className="space-y-4">
            <Field
              label="Title"
              value={book.title}
              onChange={(value) => setBook({ ...book, title: value })}
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Author"
                value={book.author}
                onChange={(value) => setBook({ ...book, author: value })}
                required
              />
              <SelectField
                label="Status"
                value={book.status}
                onChange={(value) => setBook({ ...book, status: value })}
                required
              >
                <option>Available</option>
                <option>Borrowed</option>
              </SelectField>
            </div>
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'book'}>Add book</SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel title="Borrow book" eyebrow="Identity verification">
          <form onSubmit={borrowIt} className="space-y-4">
            <Field
              label="Book ID"
              value={borrow.book_id}
              onChange={(value) => setBorrow({ ...borrow, book_id: value })}
              required
            />
            <BiometricFields
              fingerprint={borrow.fingerprint_template}
              rfid={borrow.rfid_uid}
              onFingerprint={(value) =>
                setBorrow({ ...borrow, fingerprint_template: value })
              }
              onRfid={(value) => setBorrow({ ...borrow, rfid_uid: value })}
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'borrow'}>
                Borrow book
              </SubmitButton>
            </div>
          </form>
        </Panel>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
        <Panel
          title="Books"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={['Book ID', 'Title', 'Author', 'Status']}
              rows={books.map((row) => [
                recordId(row, ['book_id', 'id']),
                fieldValue(row, ['title']),
                fieldValue(row, ['author']),
                <RecordStatus
                  key="status"
                  value={fieldValue(row, ['status'])}
                />,
              ])}
              empty="No books returned by the API."
            />
          </DataState>
        </Panel>
        <Panel title="Transactions" eyebrow="Borrow and return history">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field
                label="View transactions for user ID"
                value={userFilter}
                onChange={setUserFilter}
                placeholder="Optional user ID"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadForUser()}
              className="h-10 rounded-lg border border-input px-3 text-xs font-bold text-muted-foreground hover:border-primary/40 hover:text-primary"
            >
              Load user transactions
            </button>
          </div>
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={[
                'Transaction',
                'User',
                'Book',
                'Borrow date',
                'Return date',
                'Status',
                'Action',
              ]}
              rows={transactions.map((row) => {
                const id = recordId(row, ['trans_id', 'transaction_id', 'id']);
                const status = fieldValue(row, ['status']);
                return [
                  id,
                  fieldValue(row, ['user_id']),
                  fieldValue(row, ['book_id']),
                  fieldValue(row, ['borrow_date']),
                  fieldValue(row, ['return_date']),
                  <RecordStatus key="status" value={status} />,
                  status.toLowerCase() === 'borrowed' ? (
                    <button
                      key="return"
                      type="button"
                      disabled={pending === id}
                      onClick={() => void returnIt(id)}
                      className="rounded-md border border-input px-2 py-1 text-[10px] font-extrabold hover:border-primary/40 hover:text-primary"
                    >
                      Return
                    </button>
                  ) : (
                    '—'
                  ),
                ];
              })}
              empty="No library transactions returned by the API."
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}

export function FacilityAccessPage() {
  const [records, setRecords] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState({
    facility: '',
    fingerprint_template: '',
    rfid_uid: '',
  });
  const [userFilter, setUserFilter] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRecords(await listFacilityAccess());
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setNotice(null);
    try {
      const response = await createFacilityAccess(form);
      setNotice(
        resultNotice(
          response,
          isSuccessful(response)
            ? 'ACCESS GRANTED'
            : 'Facility access request completed.',
        ),
      );
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending(false);
    }
  }
  async function loadForUser() {
    if (!userFilter.trim()) {
      await load();
      return;
    }
    setLoading(true);
    setError('');
    try {
      setRecords(await listUserFacilityAccess(userFilter.trim()));
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        eyebrow="Campus services / access"
        title="Facility access"
        description="Verify identity before granting or denying access to university facilities."
        icon={KeyRound}
      />
      <Notice notice={notice} />
      <div className="mt-7 grid gap-5 xl:grid-cols-[.7fr_1.3fr]">
        <Panel title="Request facility access" eyebrow="Fingerprint first">
          <form onSubmit={submit} className="space-y-4">
            <Field
              label="Facility"
              value={form.facility}
              onChange={(value) => setForm({ ...form, facility: value })}
              required
              placeholder="Facility name"
            />
            <BiometricFields
              fingerprint={form.fingerprint_template}
              rfid={form.rfid_uid}
              onFingerprint={(value) =>
                setForm({ ...form, fingerprint_template: value })
              }
              onRfid={(value) => setForm({ ...form, rfid_uid: value })}
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending}>Check access</SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel
          title="Access records"
          eyebrow="Live access trail"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field
                label="View records for user ID"
                value={userFilter}
                onChange={setUserFilter}
                placeholder="Optional user ID"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadForUser()}
              className="h-10 rounded-lg border border-input px-3 text-xs font-bold text-muted-foreground hover:border-primary/40 hover:text-primary"
            >
              Load user records
            </button>
          </div>
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={['Access ID', 'User', 'Facility', 'Status', 'Timestamp']}
              rows={records.map((row) => [
                recordId(row, ['access_id', 'id']),
                fieldValue(row, ['user_id']),
                fieldValue(row, ['facility']),
                <RecordStatus
                  key="status"
                  value={fieldValue(row, ['status', 'result'])}
                />,
                fieldValue(row, ['timestamp', 'created_at']),
              ])}
              empty="No facility access records returned by the API."
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}

export function HealthCenterPage() {
  const [prescriptions, setPrescriptions] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pending, setPending] = useState('');
  const [checkIn, setCheckIn] = useState({
    fingerprint_template: '',
    rfid_uid: '',
  });
  const [medical, setMedical] = useState({
    medical_record_id: '',
    physician_id: '',
    diagnosis: '',
    notes: '',
  });
  const [prescription, setPrescription] = useState({
    medical_record_id: '',
    physician_id: '',
    medication: '',
    instructions: '',
  });
  const [dispense, setDispense] = useState({
    prescription_id: '',
    pharmacist_id: '',
    fingerprint_template: '',
    rfid_uid: '',
  });
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setPrescriptions(await listPrescriptions());
    } catch (reason) {
      setError(apiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function run(
    event: FormEvent,
    action: string,
    fn: () => Promise<ApiRecord>,
    message: string,
  ) {
    event.preventDefault();
    setPending(action);
    setNotice(null);
    try {
      const response = await fn();
      setNotice(resultNotice(response, message));
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending('');
    }
  }
  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        eyebrow="Campus services / health"
        title="Health center"
        description="Move from patient check-in through medical records, prescriptions, and pharmacy verification with live API workflows."
        icon={HeartPulse}
      />
      <Notice notice={notice} />
      <div className="mt-7 grid gap-5 xl:grid-cols-2">
        <Panel title="Patient check-in" eyebrow="Create medical queue ticket">
          <form
            onSubmit={(event) =>
              void run(
                event,
                'checkin',
                () => healthCheckIn(checkIn),
                'Patient checked in successfully.',
              )
            }
            className="space-y-4"
          >
            <BiometricFields
              fingerprint={checkIn.fingerprint_template}
              rfid={checkIn.rfid_uid}
              onFingerprint={(value) =>
                setCheckIn({ ...checkIn, fingerprint_template: value })
              }
              onRfid={(value) => setCheckIn({ ...checkIn, rfid_uid: value })}
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'checkin'}>
                Check in patient
              </SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel title="Physician consultation" eyebrow="Update medical record">
          <form
            onSubmit={(event) =>
              void run(
                event,
                'medical',
                () =>
                  updateMedicalRecord(medical.medical_record_id, {
                    physician_id: medical.physician_id,
                    diagnosis: medical.diagnosis,
                    notes: medical.notes,
                  }),
                'Medical record updated successfully.',
              )
            }
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Medical record ID"
                value={medical.medical_record_id}
                onChange={(value) =>
                  setMedical({ ...medical, medical_record_id: value })
                }
                required
              />
              <Field
                label="Physician ID"
                value={medical.physician_id}
                onChange={(value) =>
                  setMedical({ ...medical, physician_id: value })
                }
                required
              />
            </div>
            <Field
              label="Diagnosis"
              value={medical.diagnosis}
              onChange={(value) => setMedical({ ...medical, diagnosis: value })}
              required
            />
            <AreaField
              label="Notes"
              value={medical.notes}
              onChange={(value) => setMedical({ ...medical, notes: value })}
              required
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'medical'}>
                Update record
              </SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel title="Issue e-prescription" eyebrow="New prescription: Pending">
          <form
            onSubmit={(event) =>
              void run(
                event,
                'prescription',
                () => createPrescription(prescription),
                'E-prescription created successfully.',
              )
            }
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Medical record ID"
                value={prescription.medical_record_id}
                onChange={(value) =>
                  setPrescription({ ...prescription, medical_record_id: value })
                }
                required
              />
              <Field
                label="Physician ID"
                value={prescription.physician_id}
                onChange={(value) =>
                  setPrescription({ ...prescription, physician_id: value })
                }
                required
              />
            </div>
            <Field
              label="Medication"
              value={prescription.medication}
              onChange={(value) =>
                setPrescription({ ...prescription, medication: value })
              }
              required
            />
            <AreaField
              label="Instructions"
              value={prescription.instructions}
              onChange={(value) =>
                setPrescription({ ...prescription, instructions: value })
              }
              required
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'prescription'}>
                Create prescription
              </SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel title="Pharmacy dispensing" eyebrow="Verify patient identity">
          <form
            onSubmit={(event) =>
              void run(
                event,
                'dispense',
                () =>
                  dispensePrescription(dispense.prescription_id, {
                    pharmacist_id: dispense.pharmacist_id,
                    fingerprint_template: dispense.fingerprint_template,
                    rfid_uid: dispense.rfid_uid,
                  }),
                'Medication dispensed successfully.',
              )
            }
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Prescription ID"
                value={dispense.prescription_id}
                onChange={(value) =>
                  setDispense({ ...dispense, prescription_id: value })
                }
                required
              />
              <Field
                label="Pharmacist ID"
                value={dispense.pharmacist_id}
                onChange={(value) =>
                  setDispense({ ...dispense, pharmacist_id: value })
                }
                required
              />
            </div>
            <BiometricFields
              fingerprint={dispense.fingerprint_template}
              rfid={dispense.rfid_uid}
              onFingerprint={(value) =>
                setDispense({ ...dispense, fingerprint_template: value })
              }
              onRfid={(value) => setDispense({ ...dispense, rfid_uid: value })}
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending === 'dispense'}>
                Dispense medication
              </SubmitButton>
            </div>
          </form>
        </Panel>
      </div>
      <div className="mt-5">
        <Panel
          title="E-prescriptions"
          eyebrow="Prescription register"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <DataState
            loading={loading}
            error={error}
            onRetry={() => void load()}
          >
            <Table
              columns={[
                'Prescription',
                'Medical record',
                'Physician',
                'Medication',
                'Status',
                'Issued',
                'Dispensed',
              ]}
              rows={prescriptions.map((row) => [
                recordId(row, ['prescription_id', 'id']),
                fieldValue(row, ['medical_record_id']),
                fieldValue(row, ['physician_id']),
                fieldValue(row, ['medication']),
                <RecordStatus
                  key="status"
                  value={fieldValue(row, ['status'])}
                />,
                fieldValue(row, ['issued_at']),
                fieldValue(row, ['dispensed_at']),
              ])}
              empty="No prescriptions returned by the API."
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}

export function FingerprintPage() {
  const [users, setUsers] = useState<Awaited<ReturnType<typeof listUsers>>>([]);
  const [rows, setRows] = useState<ApiRecord[]>([]);
  const [userId, setUserId] = useState('');
  const [template, setTemplate] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pending, setPending] = useState(false);
  async function load() {
    if (!userId) return;
    setLoading(true);
    setNotice(null);
    try {
      setRows(await listFingerprints(userId));
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void listUsers()
      .then(setUsers)
      .catch(() => undefined);
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setNotice(null);
    try {
      await createFingerprint({ user_id: userId, template_hash: template });
      setNotice({
        type: 'success',
        message: 'Fingerprint enrollment saved successfully.',
      });
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader
        eyebrow="Identity / biometrics"
        title="Fingerprint enrollment"
        description="Register a test fingerprint template for a user and review the templates returned by the API."
        icon={ShieldCheck}
      />
      <Notice notice={notice} />
      <div className="mt-7 grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
        <Panel title="Enroll fingerprint" eyebrow="Test template values">
          <form onSubmit={submit} className="space-y-4">
            <SelectField
              label="User"
              value={userId}
              onChange={setUserId}
              required
            >
              <option value="">Select a user</option>
              {users.map((user) => (
                <option key={String(user.id)} value={String(user.id)}>
                  {user.name}
                </option>
              ))}
            </SelectField>
            <Field
              label="Template hash"
              value={template}
              onChange={setTemplate}
              required
            />
            <div className="flex justify-end">
              <SubmitButton pending={pending}>Enroll fingerprint</SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel
          title="User fingerprints"
          eyebrow="GET /fingerprints/{user_id}"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <DataState loading={loading} error="" onRetry={() => void load()}>
            <Table
              columns={['Fingerprint ID', 'User', 'Template']}
              rows={rows.map((row) => [
                recordId(row, ['fingerprint_id', 'id']),
                fieldValue(row, ['user_id']),
                row.template_hash ? '••••' : '—',
              ])}
              empty={
                userId
                  ? 'No fingerprints returned for this user.'
                  : 'Select a user to load fingerprints.'
              }
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}

export function RfidPage() {
  const [users, setUsers] = useState<Awaited<ReturnType<typeof listUsers>>>([]);
  const [rows, setRows] = useState<ApiRecord[]>([]);
  const [userId, setUserId] = useState('');
  const [uid, setUid] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pending, setPending] = useState(false);
  async function load() {
    if (!userId) return;
    setLoading(true);
    setNotice(null);
    try {
      setRows(await listRfid(userId));
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void listUsers()
      .then(setUsers)
      .catch(() => undefined);
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setNotice(null);
    try {
      await createRfid({ user_id: userId, uid });
      setNotice({
        type: 'success',
        message: 'RFID enrollment saved successfully.',
      });
      await load();
    } catch (reason) {
      setNotice({ type: 'error', message: apiErrorMessage(reason) });
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader
        eyebrow="Identity / fallback access"
        title="RFID enrollment"
        description="Register a secondary RFID credential for a user and review enrolled tags from the API."
        icon={KeyRound}
      />
      <Notice notice={notice} />
      <div className="mt-7 grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
        <Panel title="Enroll RFID tag" eyebrow="Secondary fallback method">
          <form onSubmit={submit} className="space-y-4">
            <SelectField
              label="User"
              value={userId}
              onChange={setUserId}
              required
            >
              <option value="">Select a user</option>
              {users.map((user) => (
                <option key={String(user.id)} value={String(user.id)}>
                  {user.name}
                </option>
              ))}
            </SelectField>
            <Field label="RFID UID" value={uid} onChange={setUid} required />
            <div className="flex justify-end">
              <SubmitButton pending={pending}>Enroll RFID</SubmitButton>
            </div>
          </form>
        </Panel>
        <Panel
          title="User RFID tags"
          eyebrow="GET /rfid/{user_id}"
          action={
            <RefreshButton onClick={() => void load()} loading={loading} />
          }
        >
          <DataState loading={loading} error="" onRetry={() => void load()}>
            <Table
              columns={['RFID ID', 'User', 'UID']}
              rows={rows.map((row) => [
                recordId(row, ['rfid_id', 'id']),
                fieldValue(row, ['user_id']),
                row.uid ? '••••' : '—',
              ])}
              empty={
                userId
                  ? 'No RFID tags returned for this user.'
                  : 'Select a user to load RFID tags.'
              }
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}
