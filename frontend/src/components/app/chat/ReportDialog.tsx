import { useState, type FormEvent } from 'react'
import Dialog from '../Dialog'
import OutlineButton from '../../OutlineButton'
import RaisedButton from '../../RaisedButton'

// Copy: docs/design/copy/client/06-chat.md

/** Report one message or a whole conversation to admins (FR-32). */
export default function ReportDialog({ title, body = "Tell us what's wrong. Our team will look at the messages you report.", onClose }: { title: string; body?: string; onClose: () => void }) {
  const [sent, setSent] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSent(true)
  }

  return (
    <Dialog title={title} onClose={onClose}>
      {sent ? (
        <div className="px-6 pb-6">
          <p role="status" className="mt-2 text-[15px]">
            Thanks. We'll look into it and get back to you.
          </p>
          <RaisedButton onClick={onClose} className="mt-5 w-full justify-center">
            Done
          </RaisedButton>
        </div>
      ) : (
        <form onSubmit={submit} className="px-6 pb-6">
          <label className="mt-2 block text-[15px] text-muted-foreground">
            {body}
            <textarea required rows={3} className="mt-3 w-full rounded-input border border-border bg-muted p-3 text-foreground focus:border-link" />
          </label>
          <div className="mt-5 flex justify-end gap-3">
            <OutlineButton onClick={onClose}>Not now</OutlineButton>
            <RaisedButton type="submit">Send report</RaisedButton>
          </div>
        </form>
      )}
    </Dialog>
  )
}
