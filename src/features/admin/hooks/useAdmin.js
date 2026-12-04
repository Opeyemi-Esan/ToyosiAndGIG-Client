import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/hooks/useAuth'
import { useAuthStore } from '../../auth/store/authStore'
import { hasRole } from '../../auth/utils/roles'
import * as api from '../api/adminApi'

// What the signed-in employee may do. Buttons are hidden by this; the backend still enforces it.
//   Member: view   Manager: edit   Owner: also delete, create employees, suspend
export function useRole() {
  const { user } = useAuth()
  const isOwner = hasRole(user, 'Owner')
  const isEditor = isOwner || hasRole(user, 'Manager')
  return { isOwner, isEditor, label: isOwner ? 'Owner' : isEditor ? 'Manager' : 'Member' }
}

export const useOverview = () =>
  useQuery({ queryKey: ['admin', 'overview'], queryFn: api.getOverview, staleTime: 30_000 })

// Owner only. `enabled` keeps Members and Managers from calling an endpoint that would refuse them.
export const useOwnerFinance = (enabled, range = {}) =>
  useQuery({
    queryKey: ['admin', 'overview', 'finance', range.from ?? null, range.to ?? null],
    queryFn: () => api.getOwnerFinance(range),
    enabled,
    staleTime: 30_000,
    placeholderData: keepPreviousData, // the old figures stay up while the new period loads
  })

export const useAdminProfile = () => useQuery({ queryKey: ['admin', 'profile'], queryFn: api.getProfile })

// Saves the profile, then keeps the signed-in user (sidebar name and picture) in step with it
export function useSaveProfile() {
  const qc = useQueryClient()
  const setUser = useAuthStore((s) => s.setUser)
  return useMutation({
    mutationFn: api.saveProfile,
    onSuccess: (saved) => {
      qc.setQueryData(['admin', 'profile'], saved)
      const u = useAuthStore.getState().user
      if (u && saved) {
        setUser({
          ...u,
          firstName: saved.firstName,
          lastName: saved.lastName,
          fullName: `${saved.firstName ?? ''} ${saved.lastName ?? ''}`.trim(),
          phoneNumber: saved.phoneNumber,
          profilePictureUrl: saved.profilePictureUrl,
        })
      }
    },
  })
}

export const useAdminBookings = (params) =>
  useQuery({ queryKey: ['admin', 'bookings', params], queryFn: () => api.getBookings(params), placeholderData: keepPreviousData })

export const useAdminMessages = (params) =>
  useQuery({ queryKey: ['admin', 'messages', params], queryFn: () => api.getMessages(params), placeholderData: keepPreviousData })

// Powers the bell and the sidebar badge. Refreshes every minute while the tab is open.
export const useUnreadCount = () =>
  useQuery({
    queryKey: ['admin', 'unread'],
    queryFn: api.getUnreadCount,
    refetchInterval: 60_000,
    staleTime: 30_000,
  })

export const usePayments = (params) =>
  useQuery({ queryKey: ['admin', 'payments', params], queryFn: () => api.getPayments(params), placeholderData: keepPreviousData })

export const usePaymentSummary = () =>
  useQuery({ queryKey: ['admin', 'payment-summary'], queryFn: api.getPaymentSummary, staleTime: 30_000 })

export const useExportPayments = () => useMutation({ mutationFn: api.exportPayments })

export const useEmployees = () => useQuery({ queryKey: ['admin', 'employees'], queryFn: api.getEmployees, staleTime: 30_000 })

export const useEmployee = (userId) =>
  useQuery({ queryKey: ['admin', 'employee', userId], queryFn: () => api.getEmployee(userId), enabled: Boolean(userId) })

export const useRoles = (enabled) => useQuery({ queryKey: ['admin', 'roles'], queryFn: api.getRoles, enabled, staleTime: 5 * 60_000 })

// Small helper: run a mutation, then refresh whatever the change touches
function useAdminMutation(fn, invalidate) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => invalidate.forEach((key) => qc.invalidateQueries({ queryKey: ['admin', ...key] })),
  })
}

export const useMarkRead = () => useAdminMutation(api.markMessageRead, [['messages'], ['unread'], ['overview']])
export const useMessageReplies = (id) =>
  useQuery({ queryKey: ['admin', 'messages', 'replies', id], queryFn: () => api.getMessageReplies(id), enabled: Boolean(id), refetchInterval: 60_000 })

// After a reply the list refreshes too (the message becomes read and shows "Replied")
export const useSendReply = () => useAdminMutation(api.sendMessageReply, [['messages'], ['unread'], ['overview']])
export const useSetBookingStatus = () => useAdminMutation(api.setBookingStatus, [['bookings'], ['overview']])
export const useDeleteBooking = () => useAdminMutation(api.deleteBooking, [['bookings'], ['overview']])
export const useCreateEmployee = () => useAdminMutation(api.createEmployee, [['employees'], ['overview']])
export const useUpdateEmployee = () => useAdminMutation(api.updateEmployee, [['employees'], ['employee']])
export const useSetSuspended = () => useAdminMutation(api.setSuspended, [['employees'], ['employee'], ['overview']])
export const useDeleteEmployee = () => useAdminMutation(api.deleteEmployee, [['employees'], ['employee'], ['overview']])

// ---- Media -------------------------------------------------------------------------------------------------------
export const useAdminSongs = () => useQuery({ queryKey: ['admin', 'songs'], queryFn: api.getSongs })

export const useAdminGallery = (params) =>
  useQuery({ queryKey: ['admin', 'gallery', params], queryFn: () => api.getGalleryPage(params), placeholderData: keepPreviousData })

export const useAdminOwanbe = (params) =>
  useQuery({ queryKey: ['admin', 'owanbe', params], queryFn: () => api.getOwanbeList(params), placeholderData: keepPreviousData })

// After a change, refresh both the admin lists and what visitors see on the public pages
const MEDIA_KEYS = {
  song: [['admin', 'songs'], ['songs'], ['featuredsongs']],
  gallery: [['admin', 'gallery'], ['gallery']],
  owanbe: [['admin', 'owanbe'], ['owanbe']],
}

function useMediaMutation(kind, fn) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => MEDIA_KEYS[kind].forEach((queryKey) => qc.invalidateQueries({ queryKey })),
  })
}

export const useSaveMedia = (kind) => useMediaMutation(kind, (vars) => api.saveMedia(kind, vars))
export const useDeleteMedia = (kind) => useMediaMutation(kind, (vars) => api.deleteMedia(kind, vars))

// ---- Orders (availability) and event payouts -----------------------------------------------------------------
export const useOrders = (scope) =>
  useQuery({ queryKey: ['admin', 'orders', 'list', scope], queryFn: () => api.getOrders(scope), placeholderData: keepPreviousData })

// Powers the "Order" badge. Refreshes every minute while the tab is open.
export const useOrderUnread = () =>
  useQuery({ queryKey: ['admin', 'order-unread'], queryFn: api.getOrderUnread, refetchInterval: 60_000, staleTime: 30_000 })

export const useOrder = (id) =>
  useQuery({ queryKey: ['admin', 'orders', 'detail', id], queryFn: () => api.getOrder(id), enabled: Boolean(id), refetchInterval: 45_000 })

const ORDER_KEYS = [['orders'], ['order-unread']]
export const useMarkOrderRead = () => useAdminMutation(api.markOrderRead, ORDER_KEYS)
export const useRespondToOrder = () => useAdminMutation(api.respondToOrder, ORDER_KEYS)

export const useFinancialReport = (id, enabled) =>
  useQuery({ queryKey: ['admin', 'orders', 'report', id], queryFn: () => api.getReport(id), enabled: Boolean(id) && enabled })

// Everything under 'orders' (the report, the list and the detail all show these numbers)
// (the Owner's overview totals include these figures too)
const REPORT_KEYS = [['orders'], ['overview']]
export const useSetAttendance = () => useAdminMutation(api.setAttendance, REPORT_KEYS)
export const useMarkPaid = () => useAdminMutation(api.markPaid, REPORT_KEYS)
export const useUndoPaid = () => useAdminMutation(api.undoPaid, REPORT_KEYS)
export const useSetExpense = () => useAdminMutation(api.setExpense, REPORT_KEYS)
export const useUndoExpense = () => useAdminMutation(api.undoExpense, REPORT_KEYS)