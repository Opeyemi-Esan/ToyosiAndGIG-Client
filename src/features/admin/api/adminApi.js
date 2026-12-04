import apiClient, { unwrap } from '../../../services/apiClient'

// Every admin path in one place. Case does not matter to ASP.NET routing.
const P = {
  overview: '/api/admin/overview',
  ownerFinance: '/api/admin/overview/finance',
  profile: '/api/admin/profile',
  bookings: '/api/admin/bookings',
  messages: '/api/admin/messages',
  unread: '/api/admin/messages/unread-count',
  markRead: (id) => `/api/Contact/${encodeURIComponent(id)}/read`,
  setStatus: '/api/Booking/update-booking-status',
  deleteBooking: '/api/Booking/delete-booking',
  employees: '/api/Employee',
  employee: (userId) => `/api/Employee/${encodeURIComponent(userId)}`,
  createEmployee: '/api/Employee/employee_registration',
  roles: '/api/Employee/roles',
  suspend: (userId) => `/api/Employee/${encodeURIComponent(userId)}/suspend`,
  unsuspend: (userId) => `/api/Employee/${encodeURIComponent(userId)}/unsuspend`,
  updateProfile: (email) => `/api/Account/update-profile/${encodeURIComponent(email)}`,
  deleteAccount: '/api/Account/admin-delete-account',
  payments: '/api/admin/payments',
  paymentSummary: '/api/admin/payments/summary',
  paymentExport: '/api/admin/payments/export',
}

// Background reads are silent (skeletons show instead of the full-screen loader).
// Writes are not silent, so the GG loader blocks double clicks while they run.
const silent = { silent: true }

export const getOverview = async () => unwrap(await apiClient.get(P.overview, silent))

// Owner only: the three money totals on the overview (the backend refuses everyone else)
// from/to are yyyy-mm-dd and both optional (none = all time). Dates belong to the event date.
export const getOwnerFinance = async ({ from, to } = {}) =>
  unwrap(await apiClient.get(P.ownerFinance, { ...silent, params: { from, to } }))

export const getBookings = async ({ status, isPaid, search, page, pageSize }) =>
  unwrap(
    await apiClient.get(P.bookings, {
      ...silent,
      params: { status: status || undefined, isPaid: isPaid || undefined, search: search || undefined, page, pageSize },
    }),
  )

export const getMessages = async ({ unreadOnly, page, pageSize }) =>
  unwrap(await apiClient.get(P.messages, { ...silent, params: { unreadOnly: unreadOnly || undefined, page, pageSize } }))

export const getUnreadCount = async () => unwrap(await apiClient.get(P.unread, silent))

export const markMessageRead = async (id) => {
  await apiClient.patch(P.markRead(id), null, silent)
}

// status: 'Approved' | 'Rejected' | 'Completed'
// Approving needs finalBookingAmount and completing needs totalMadeOnStage (Owner only)
export const setBookingStatus = async ({ bookingNumber, status, reasonForRejection, finalBookingAmount, totalMadeOnStage }) => {
  await apiClient.put(P.setStatus, {
    bookingNumber,
    status,
    reasonForRejection: reasonForRejection || null,
    finalBookingAmount: finalBookingAmount ?? null,
    totalMadeOnStage: totalMadeOnStage ?? null,
  })
}

export const deleteBooking = async ({ bookingNumber, password }) => {
  await apiClient.delete(P.deleteBooking, { params: { bookingNumber, password } })
}

export const getEmployees = async () => unwrap(await apiClient.get(P.employees, silent))
export const getEmployee = async (userId) => unwrap(await apiClient.get(P.employee(userId), silent))
export const getRoles = async () => unwrap(await apiClient.get(P.roles, silent))

export const createEmployee = async (values) => unwrap(await apiClient.post(P.createEmployee, values))

// currentPassword is the PASSWORD OF THE PERSON MAKING THE CHANGE (never the team member's).
// role is optional and only the Owner may change it.
export const updateEmployee = async ({ email, firstName, lastName, phoneNumber, position, department, role, currentPassword }) => {
  await apiClient.put(P.updateProfile(email), {
    firstName,
    lastName,
    phoneNumber,
    position,
    department,
    role: role || null,
    currentPassword,
  })
}

export const setSuspended = async ({ userId, suspend }) => {
  await apiClient.patch(suspend ? P.suspend(userId) : P.unsuspend(userId))
}

// password is the Owner's own password. It goes in the body, never in the URL.
export const deleteEmployee = async ({ email, password }) => {
  await apiClient.delete(P.deleteAccount, { data: { userEmail: email, password } })
}

// ---- Payments ----------------------------------------------------------------------------------------------
const paymentParams = ({ status, search, from, to }) => ({
  status: status || undefined,
  search: search || undefined,
  from: from || undefined,
  to: to || undefined,
})

export const getPayments = async ({ page, pageSize, ...filters }) =>
  unwrap(await apiClient.get(P.payments, { ...silent, params: { ...paymentParams(filters), page, pageSize } }))

export const getPaymentSummary = async () => unwrap(await apiClient.get(P.paymentSummary, silent))

// Downloads the CSV for the current filters. Sent with the access token, so it goes through apiClient.
export const exportPayments = async (filters) => {
  const res = await apiClient.get(P.paymentExport, { params: paymentParams(filters), responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = `payments-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ---- Media (songs, gallery, owanbe) --------------------------------------------------------------------------
const MEDIA = {
  song: { list: '/api/Song/songs', create: '/api/Song/upload-song', update: '/api/Song/update-song', remove: '/api/Song/delete-song' },
  gallery: { list: '/api/Gallery/get-gallery', create: '/api/Gallery/upload-gallery', update: '/api/Gallery/update-gallery', remove: '/api/Gallery/delete-gallery' },
  owanbe: { list: '/api/Owanbe/get-owanbe', create: '/api/Owanbe/upload-owanbe', update: '/api/Owanbe/update-owanbe', remove: '/api/Owanbe/delete-owanbe' },
}

// Enums may arrive as names ("Video") or numbers (1), depending on the server's JSON settings
const named = (v, names) => (typeof v === 'number' || /^\d+$/.test(String(v)) ? (names[Number(v)] ?? '') : (v ?? ''))

export const getSongs = async () => {
  const list = (await unwrap(await apiClient.get(MEDIA.song.list, silent))) ?? []
  return list.map((s) => ({
    ...s,
    mediaType: named(s.mediaType, ['Audio', 'Video']),
    songType: named(s.songType, ['Single', 'Album', 'EP', 'Mixtape', 'Live', 'Remix', 'Cover', 'Compilation']),
  }))
}

// The gallery is paged on the server. A plain list is accepted too.
export const getGalleryPage = async ({ mediaType, pageNumber, pageSize }) => {
  const data = await unwrap(
    await apiClient.get(MEDIA.gallery.list, { ...silent, params: { mediaType: mediaType || undefined, pageNumber, pageSize } }),
  )
  const raw = Array.isArray(data) ? data : (data?.items ?? [])
  const totalCount = Array.isArray(data) ? raw.length : (data?.totalCount ?? raw.length)
  return {
    items: raw.map((g) => ({ ...g, mediaType: named(g.mediaType, ['Image', 'Videos']) })),
    totalCount,
    totalPages: Array.isArray(data) ? 1 : Math.max(1, data?.totalPages ?? Math.ceil(totalCount / pageSize)),
  }
}

export const getOwanbeList = async ({ category }) => {
  const list = (await unwrap(await apiClient.get(MEDIA.owanbe.list, { ...silent, params: { category: category || undefined } }))) ?? []
  return list.map((o) => ({ ...o, owanbeCategory: named(o.owanbeCategory, ['Highlights', 'Live']) }))
}

// Builds multipart/form-data. Empty values are left out; booleans go as "true"/"false"; arrays repeat the key.
function toFormData(fields) {
  const fd = new FormData()
  Object.entries(fields).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) value.forEach((item) => fd.append(key, item))
    else fd.append(key, value instanceof Blob ? value : String(value))
  })
  return fd
}

// Create (no id) or update (with id). Uploads are silent (the form shows its own progress bar) and have no timeout.
export const saveMedia = async (kind, { id, fields, onProgress }) => {
  const body = toFormData(id ? { Id: id, ...fields } : fields)
  const res = await apiClient[id ? 'put' : 'post'](id ? MEDIA[kind].update : MEDIA[kind].create, body, {
    silent: true,
    timeout: 0,
    onUploadProgress: (e) => {
      if (e.total) onProgress?.(Math.min(100, Math.round((e.loaded * 100) / e.total)))
    },
  })
  return unwrap(res)
}

export const deleteMedia = async (kind, { id, password }) => {
  await apiClient.delete(MEDIA[kind].remove, { data: { Id: id, Password: password } })
}

// ---- Orders (availability) and event payouts ----------------------------------------------------------------
const O = '/api/admin/orders'
const orderUrl = (id) => `${O}/${encodeURIComponent(id)}`
const payoutUrl = (recipientId) => `${O}/payouts/${encodeURIComponent(recipientId)}`

// scope: 'upcoming' | 'past'
export const getOrders = async (scope) => unwrap(await apiClient.get(O, { ...silent, params: { scope } }))
export const getOrderUnread = async () => unwrap(await apiClient.get(`${O}/unread-count`, silent))
export const getOrder = async (id) => unwrap(await apiClient.get(orderUrl(id), silent))

// Opening an order marks it read for the signed-in employee
export const markOrderRead = async (id) => {
  await apiClient.post(`${orderUrl(id)}/read`, null, silent)
}
// Replies are sent from the dashboard: the backend emails the sender and keeps a copy
export const getMessageReplies = async (id) => unwrap(await apiClient.get(`/api/admin/messages/${encodeURIComponent(id)}/replies`, silent))
export const sendMessageReply = async ({ id, message }) =>
  unwrap(await apiClient.post(`/api/admin/messages/${encodeURIComponent(id)}/replies`, { message }))

// available: true | false. A reason is required when it is false.
export const respondToOrder = async ({ id, available, reason }) => {
  await apiClient.put(`${orderUrl(id)}/respond`, { available, reason: available ? null : reason })
}

// Managers and Owners only: the Financial Report (funds, disbursements and the staff list)
export const getReport = async (id) => unwrap(await apiClient.get(`${orderUrl(id)}/report`, silent))
export const setAttendance = async ({ recipientId, attendance }) => {
  await apiClient.put(`${payoutUrl(recipientId)}/attendance`, { attendance })
}
export const markPaid = async ({ recipientId, amount }) => {
  await apiClient.put(`${payoutUrl(recipientId)}/payment`, { amount })
}
export const undoPaid = async ({ recipientId }) => {
  await apiClient.delete(`${payoutUrl(recipientId)}/payment`)
}

// category: 'Sound' | 'Logistics' | 'Contractors'. Recording is Manager and Owner, undoing is Owner only.
export const setExpense = async ({ orderId, category, amount }) => {
  await apiClient.put(`${orderUrl(orderId)}/expenses/${encodeURIComponent(category)}`, { amount })
}
export const undoExpense = async ({ orderId, category }) => {
  await apiClient.delete(`${orderUrl(orderId)}/expenses/${encodeURIComponent(category)}`)
}

// ---- Own profile (any signed-in staff member) ----------------------------------------------------------------
export const getProfile = async () => unwrap(await apiClient.get(P.profile, silent))

// One request: the changed details, an optional new picture and optional new password.
// currentPassword is always required; the backend checks it before it changes anything.
export const saveProfile = async ({ fields, picture, currentPassword, newPassword }) => {
  const body = toFormData({ ...fields, currentPassword, newPassword, picture })
  return unwrap(await apiClient.put(P.profile, body, { timeout: 0 }))
}