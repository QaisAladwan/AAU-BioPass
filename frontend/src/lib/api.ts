export interface User {
  id: string | number;
  name: string;
  email: string;
  phone: string;
  status: string;
}

export type ApiRecord = Record<string, unknown>;

export class ApiError extends Error {
  status: number;
  detail?: string;

  constructor(message: string, status: number, detail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    // Only JSON bodies need a content type.
    const headers = new Headers(init?.headers);
    if (typeof init?.body === 'string' && !headers.has('Content-Type'))
      headers.set('Content-Type', 'application/json');
    response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: 'include',
      ...init,
      headers,
    });
  } catch {
    throw new ApiError(
      'The API could not be reached. Check that the campus service is running.',
      0,
    );
  }

  const raw = await response.text();
  let payload: unknown;
  try {
    payload = raw ? JSON.parse(raw) : undefined;
  } catch {
    payload = raw;
  }

  if (!response.ok) {
    const record =
      typeof payload === 'object' && payload !== null
        ? (payload as Record<string, unknown>)
        : {};
    const detail = formatDetail(
      record.detail ?? record.message ?? record.error,
    );
    const message =
      detail ||
      {
        400: 'Please check the submitted information.',
        401: 'Your session is not authorized for this request.',
        403: 'You do not have permission to perform this action.',
        404: 'The requested record was not found.',
        422: 'The submitted data is not valid. Review the highlighted fields.',
        500: 'The campus service encountered an error.',
      }[response.status] ||
      `The request failed with status ${response.status}.`;
    throw new ApiError(message, response.status, detail);
  }

  return payload as T;
}

function formatDetail(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const messages = value
      .map((item) => {
        if (typeof item === 'string') return item;
        if (typeof item === 'object' && item !== null) {
          const record = item as ApiRecord;
          const location = Array.isArray(record.loc)
            ? record.loc.join('.')
            : '';
          const message = typeof record.msg === 'string' ? record.msg : '';
          return location && message ? `${location}: ${message}` : message;
        }
        return '';
      })
      .filter(Boolean);
    return messages.length ? messages.join(' · ') : undefined;
  }
  return undefined;
}

function unwrapList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>;
    for (const key of ['items', 'data', 'users', 'results']) {
      if (Array.isArray(record[key])) return record[key];
    }
  }
  return [];
}

export function toRecord(value: unknown): ApiRecord {
  return typeof value === 'object' && value !== null
    ? (value as ApiRecord)
    : {};
}

export function toList(payload: unknown): ApiRecord[] {
  return unwrapList(payload).map(toRecord);
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  return request<T>(path, init);
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'The campus service could not be reached. Check that the API is running and try again.';
}

function jsonRequest(method: string, data: unknown): RequestInit {
  return { method, body: JSON.stringify(data) };
}

async function listRecords(path: string): Promise<ApiRecord[]> {
  return toList(await request<unknown>(path));
}

function normalizeId(value: unknown): string | number {
  return (value ?? '') as string | number;
}

function normalizeUser(value: unknown): User {
  const record = toRecord(value);
  return {
    id: (record.id ?? record.user_id ?? '') as string | number,
    name: String(record.name ?? ''),
    email: String(record.email ?? ''),
    phone: String(record.phone ?? ''),
    status: String(record.status ?? 'active'),
  };
}

export async function listUsers(): Promise<User[]> {
  const payload = await request<unknown>('/users');
  return unwrapList(payload).map(normalizeUser);
}

export async function getUser(userId: string): Promise<User> {
  return normalizeUser(
    await request<unknown>(`/users/${encodeURIComponent(userId)}`),
  );
}

export async function createUser(
  data: Omit<User, "id">,
): Promise<User> {
  return normalizeUser(
    await request<unknown>('/users', jsonRequest('POST', data)),
  );
}

export async function countResource(path: string): Promise<number> {
  const payload = await request<unknown>(path);
  return unwrapList(payload).length;
}

export interface Role extends ApiRecord {
  id: string | number;
  name: string;
  description: string;
}

export async function listRoles(): Promise<Role[]> {
  return (await listRecords('/roles')).map((record) => ({
    ...record,
    id: normalizeId(record.id ?? record.role_id),
    name: String(record.name ?? ''),
    description: String(record.description ?? ''),
  }));
}

export async function createRole(data: {
  name: string;
  description: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/roles', jsonRequest('POST', data));
}

export async function assignRole(data: {
  user_id: string | number;
  role_id: string | number;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/user-roles', jsonRequest('POST', data));
}

export async function createFingerprint(data: {
  user_id: string | number;
  template_hash: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/fingerprints', jsonRequest('POST', data));
}

export async function listFingerprints(
  userId: string | number,
): Promise<ApiRecord[]> {
  return listRecords(`/fingerprints/${encodeURIComponent(String(userId))}`);
}

export async function createRfid(data: {
  user_id: string | number;
  uid: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/rfid', jsonRequest('POST', data));
}

export async function listRfid(userId: string | number): Promise<ApiRecord[]> {
  return listRecords(`/rfid/${encodeURIComponent(String(userId))}`);
}

export async function authenticate(data: {
  fingerprint_template: string | null;
  rfid_uid: string | null;
  service_id: number | null;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/authenticate', jsonRequest('POST', data));
}

export async function listAuthenticationAttempts(): Promise<ApiRecord[]> {
  return listRecords('/authentication-attempts');
}

export async function createCourse(data: {
  name: string;
  instructor_id: string | number;
  schedule: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/courses', jsonRequest('POST', data));
}

export async function listCourses(): Promise<ApiRecord[]> {
  return listRecords('/courses');
}

export async function attendanceCheckIn(data: {
  course_id: string | number;
  fingerprint_template: string;
  rfid_uid: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/attendance/check-in', jsonRequest('POST', data));
}

export async function listAttendance(): Promise<ApiRecord[]> {
  return listRecords('/attendance');
}

export async function listAttendanceByCourse(
  courseId: string | number,
): Promise<ApiRecord[]> {
  return listRecords(
    `/attendance/course/${encodeURIComponent(String(courseId))}`,
  );
}

export async function createQueueTicket(data: {
  office: string;
  fingerprint_template: string;
  rfid_uid: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/queue-tickets', jsonRequest('POST', data));
}

export async function listQueueTickets(): Promise<ApiRecord[]> {
  return listRecords('/queue-tickets');
}

export async function listUserQueueTickets(
  userId: string | number,
): Promise<ApiRecord[]> {
  return listRecords(
    `/queue-tickets/user/${encodeURIComponent(String(userId))}`,
  );
}

export async function updateQueueTicketStatus(
  ticketId: string | number,
  status: string,
): Promise<ApiRecord> {
  return request<ApiRecord>(
    `/queue-tickets/${encodeURIComponent(String(ticketId))}/status`,
    jsonRequest('PATCH', { status }),
  );
}

export async function callNextQueueTicket(office: string): Promise<ApiRecord> {
  return request<ApiRecord>(
    `/queue-tickets/call-next?office=${encodeURIComponent(office)}`,
    { method: 'POST' },
  );
}

export async function createBook(data: {
  title: string;
  author: string;
  status: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/books', jsonRequest('POST', data));
}

export async function listBooks(): Promise<ApiRecord[]> {
  return listRecords('/books');
}

export async function borrowBook(data: {
  book_id: string | number;
  fingerprint_template: string;
  rfid_uid: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/library/borrow', jsonRequest('POST', data));
}

export async function returnBook(
  transactionId: string | number,
): Promise<ApiRecord> {
  return request<ApiRecord>(
    `/library/return/${encodeURIComponent(String(transactionId))}`,
    { method: 'POST' },
  );
}

export async function listLibraryTransactions(): Promise<ApiRecord[]> {
  return listRecords('/library/transactions');
}

export async function listUserLibraryTransactions(
  userId: string | number,
): Promise<ApiRecord[]> {
  return listRecords(
    `/library/transactions/user/${encodeURIComponent(String(userId))}`,
  );
}

export async function createFacilityAccess(data: {
  facility: string;
  fingerprint_template: string;
  rfid_uid: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/facility-access', jsonRequest('POST', data));
}

export async function listFacilityAccess(): Promise<ApiRecord[]> {
  return listRecords('/facility-access');
}

export async function listUserFacilityAccess(
  userId: string | number,
): Promise<ApiRecord[]> {
  return listRecords(
    `/facility-access/user/${encodeURIComponent(String(userId))}`,
  );
}

export async function healthCheckIn(data: {
  fingerprint_template: string;
  rfid_uid: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/health/check-in', jsonRequest('POST', data));
}

export async function updateMedicalRecord(
  medicalRecordId: string | number,
  data: { physician_id: string | number; diagnosis: string; notes: string },
): Promise<ApiRecord> {
  return request<ApiRecord>(
    `/health/medical-records/${encodeURIComponent(String(medicalRecordId))}`,
    jsonRequest('PATCH', data),
  );
}

export async function createPrescription(data: {
  medical_record_id: string | number;
  physician_id: string | number;
  medication: string;
  instructions: string;
}): Promise<ApiRecord> {
  return request<ApiRecord>('/health/prescriptions', jsonRequest('POST', data));
}

export async function listPrescriptions(): Promise<ApiRecord[]> {
  return listRecords('/health/prescriptions');
}

export async function dispensePrescription(
  prescriptionId: string | number,
  data: {
    pharmacist_id: string | number;
    fingerprint_template: string;
    rfid_uid: string;
  },
): Promise<ApiRecord> {
  return request<ApiRecord>(
    `/health/prescriptions/${encodeURIComponent(String(prescriptionId))}/dispense`,
    jsonRequest('POST', data),
  );
}
