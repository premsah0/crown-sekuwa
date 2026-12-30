import { AlertCircle, CheckCircle2, X } from 'lucide-react'

export interface ToastMessage {
  id: number
  kind: 'success' | 'error'
  text: string
}

interface AdminToastProps {
  toast: ToastMessage | null
  onDismiss: () => void
}

export function AdminToast({ toast, onDismiss }: AdminToastProps) {
  if (!toast) return null

  const isSuccess = toast.kind === 'success'

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-md sm:left-auto"
    >
      <div
        className={`flex items-start gap-3 rounded-xl border border-[#E6DDD0] border-l-4 bg-white px-4 py-3 text-sm text-[#1F1A17] shadow-lg ${
          isSuccess ? 'border-l-[#B88A2E]' : 'border-l-red-600'
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B88A2E]" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
        )}
        <p className="flex-1 leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="cursor-pointer text-[#665E54] transition-colors hover:text-[#1F1A17]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export default AdminToast
