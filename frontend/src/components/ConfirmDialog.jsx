import Button from './Button'
import { AlertCircleIcon } from './Icons'
import Modal from './Modal'

/**
 * Reusable confirmation dialog for destructive actions such as deleting an ingredient.
 */
function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm action',
  message = 'Are you sure you want to continue?',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <div className="flex items-start gap-3.5">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-danger-light text-danger">
          <AlertCircleIcon className="h-5 w-5" />
        </span>
        <p className="pt-1 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
          {message}
        </p>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          {cancelLabel}
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}

export default ConfirmDialog
