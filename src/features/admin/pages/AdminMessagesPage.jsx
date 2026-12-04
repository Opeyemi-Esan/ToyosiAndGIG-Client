import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAdminMessages, useMarkRead, useMessageReplies, useRole, useSendReply } from '../hooks/useAdmin'
import AIcon from '../components/AIcon'
import Sheet from '../components/Sheet'
import { ABtn, EmptyState, ErrorState, PageHeader, Skeleton, UserAvatar } from '../components/ui'
import { fmtDateTime, timeAgo } from '../utils/adminFormat'

const PAGE_SIZE = 12

function useIsLarge() {
  const query = '(min-width: 1024px)'
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return matches
}

const MAX_REPLY = 4000

// Replying happens right here: the box opens under the message, the backend emails the sender.
function ReplyBox({ message }) {
  const send = useSendReply()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    if (open) box.current?.focus()
  }, [open])

  const trimmed = text.trim()
  const canSend = trimmed.length >= 2 && trimmed.length <= MAX_REPLY && !send.isPending

  function submit(e) {
    e?.preventDefault()
    if (!canSend) return
    send.mutate(
      { id: message.id, message: trimmed },
      {
        onSuccess: () => {
          setOpen(false)
          setText('')
          setSent(true)
        },
      },
    )
  }

  if (!open) {
    return (
      <div className="mt-6">
        {sent && (
          <p role="status" className="mb-3 flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
            <AIcon name="check" className="h-4 w-4" /> Your reply was sent to {message.email}.
          </p>
        )}
        <ABtn
          tone="primary"
          icon="mail"
          onClick={() => {
            setSent(false)
            send.reset()
            setOpen(true)
          }}
        >
          Reply
        </ABtn>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-line p-4">
      <p className="text-sm">
        <span className="text-muted">To </span>
        <span className="font-medium [overflow-wrap:anywhere]">{message.email}</span>
      </p>
      <p className="mt-0.5 text-sm text-muted [overflow-wrap:anywhere]">Re: {message.subject}</p>
      <label htmlFor="reply-text" className="sr-only">
        Your reply
      </label>
      <textarea
        id="reply-text"
        ref={box}
        rows={6}
        maxLength={MAX_REPLY}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') submit(e)
        }}
        placeholder="Write your reply…"
        className="mt-3 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2.5 text-[15px] text-fg placeholder:text-muted/70 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
      />
      <div className="mt-1 flex items-center justify-between text-xs text-muted">
        <span>Ctrl + Enter to send</span>
        <span className="tabular-nums">
          {text.length}/{MAX_REPLY}
        </span>
      </div>
      {send.error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          {send.error.message}
        </p>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <ABtn tone="ghost" onClick={() => setOpen(false)} disabled={send.isPending}>
          Cancel
        </ABtn>
        <ABtn tone="primary" type="submit" icon="mail" disabled={!canSend} loading={send.isPending}>
          Send reply
        </ABtn>
      </div>
    </form>
  )
}

function Replies({ messageId }) {
  const { data } = useMessageReplies(messageId)
  if (!data?.length) return null
  return (
    <section aria-label="Replies" className="mt-6 space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Replies</h4>
       {data.map((r) => (
        <div key={r.id} className={r.fromSender ? 'rounded-xl border border-line p-4 sm:mr-8' : 'rounded-xl bg-brand-500/10 p-4 sm:ml-8'}>
          <p className="text-xs text-muted">
            {r.fromSender ? `${r.sentByName} replied` : r.sentByName} · {fmtDateTime(r.sentAt)}
          </p>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{r.body}</p>
        </div>
      ))}
    </section>
  )
}

function Reader({ message, canReply }) {
  return (
    <article>
      <div className="flex items-center gap-3">
        <UserAvatar name={message.name} className="h-12 w-12 text-base" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{message.name}</p>
          <p className="truncate text-sm text-muted">{message.email}</p>
        </div>
      </div>
      <h3 className="mt-5 text-lg font-bold leading-snug">{message.subject}</h3>
      <p className="mt-1 text-xs text-muted">{fmtDateTime(message.createdAt)}</p>
      {/* whitespace-pre-wrap keeps the sender's paragraphs; React escapes the text, so nothing can run */}
      <p className="mt-5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{message.message}</p>
      <Replies messageId={message.id} />
      {canReply ? <ReplyBox message={message} /> : <p className="mt-6 text-sm text-muted">Only Managers and the Owner can reply.</p>}
    </article>
  )
}

export default function AdminMessagesPage() {
  const [params, setParams] = useSearchParams()
  const unreadOnly = params.get('unread') === '1'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { isEditor } = useRole()
  const isLarge = useIsLarge()
  const markRead = useMarkRead()
  const [selected, setSelected] = useState(null)

  const { data, isPending, isError, isPlaceholderData, refetch } = useAdminMessages({ unreadOnly, page, pageSize: PAGE_SIZE })
  const items = data?.items ?? []

  const open = (m) => {
    setSelected(m)
    // Only Managers and Owners may mark as read (the backend enforces it too)
    if (isEditor && !m.isRead) markRead.mutate(m.id)
  }

  const setFilter = (next) => setParams(next, { replace: true })
  // After it is marked read the list refreshes; keep the open message in step
  const current = selected && (items.find((m) => m.id === selected.id) ?? selected)

  return (
    <>
      <PageHeader title="Messages" subtitle={data ? `${data.totalCount} ${unreadOnly ? 'unread' : 'in total'}` : 'Messages from your contact page.'}>
        <div className="glass inline-flex rounded-full p-1">
          {[
            ['All', false],
            ['Unread', true],
          ].map(([label, value]) => (
            <button
              key={label}
              type="button"
              aria-pressed={unreadOnly === value}
              onClick={() => setFilter(value ? { unread: '1' } : {})}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition ${
                unreadOnly === value ? 'bg-brand-500 text-ink shadow-[0_0_20px_-6px] shadow-brand-500' : 'text-muted hover:text-fg'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </PageHeader>

      {isPending ? (
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="We couldn't load messages." onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState
          icon="inbox"
          title={unreadOnly ? 'No unread messages' : 'No messages yet'}
          text={unreadOnly ? 'You are all caught up.' : 'Messages sent from the contact page will appear here.'}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,26rem)_1fr]">
          <div className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <ul className="space-y-2">
              {items.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => open(m)}
                    aria-current={current?.id === m.id && isLarge ? 'true' : undefined}
                    className={`glass lift flex w-full cursor-pointer items-start gap-3 rounded-2xl p-4 text-left ${
                      current?.id === m.id && isLarge ? 'border-brand-500/60 bg-brand-500/10' : ''
                    }`}
                  >
                    <UserAvatar name={m.name} className="h-10 w-10 text-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={`truncate text-sm ${m.isRead ? 'font-medium' : 'font-bold'}`}>{m.name}</span>
                        <span className="shrink-0 text-xs text-muted">{timeAgo(m.createdAt)}</span>
                      </span>
                      <span className={`block truncate text-sm ${m.isRead ? 'text-muted' : 'font-semibold'}`}>{m.subject}</span>
                      <span className="mt-0.5 line-clamp-1 text-xs text-muted">{m.message}</span>
                    </span>
                    {m.replyCount > 0 && <span className="mt-1 shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Replied</span>}
                    {!m.isRead && <span aria-label="Unread" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-400 shadow-[0_0_10px] shadow-brand-400" />}
                  </button>
                </li>
              ))}
            </ul>

            {(data.totalPages ?? 1) > 1 && (
              <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setFilter({ ...(unreadOnly && { unread: '1' }), page: String(page - 1) })}
                  className="cursor-pointer rounded-xl border border-line px-4 py-2 font-medium hover:bg-fg/5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-muted">
                  Page {page} of {data.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  onClick={() => setFilter({ ...(unreadOnly && { unread: '1' }), page: String(page + 1) })}
                  className="cursor-pointer rounded-xl border border-line px-4 py-2 font-medium hover:bg-fg/5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>

          {/* Desktop: reading pane beside the list */}
          <div className="hidden lg:block">
            <div className="glass sticky top-24 min-h-[20rem] rounded-2xl p-6">
              {current ? (
                <Reader key={current.id} message={current} canReply={isEditor} />
              ) : (
                <div className="grid min-h-[16rem] place-items-center text-center text-muted">
                  <div>
                    <AIcon name="mailopen" className="mx-auto h-10 w-10 opacity-60" />
                    <p className="mt-3 text-sm">Select a message to read it.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Phones and tablets: the message opens in a sheet */}
      {!isLarge && (
        <Sheet open={Boolean(current)} onClose={() => setSelected(null)} title="Message" subtitle={current?.name}>
          {current && <Reader key={current.id} message={current} canReply={isEditor} />}
        </Sheet>
      )}
    </>
  )
}