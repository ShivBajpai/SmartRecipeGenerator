import { useState } from 'react'
import {
  LEFTOVER_CATEGORIES,
  LEFTOVER_UNITS,
} from '../utilities/leftoverConstants'
import { getTodayIso } from '../utilities/leftoverHelpers'
import Button from './Button'
import ImageUploadField from './ImageUploadField'
import Modal from './Modal'

const INPUT_CLASS =
  'w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/15'

const ERROR_INPUT_CLASS =
  'border-danger/70 focus:border-danger focus:ring-danger/15'

function getInitialFormState(initialLeftover) {
  if (!initialLeftover) {
    return {
      name: '',
      category: 'Cooked Food',
      quantity: '',
      unit: 'bowls',
      dateStored: getTodayIso(),
      useByDate: '',
      notes: '',
      imageDataUrl: null,
      imageName: null,
    }
  }

  return {
    name: initialLeftover.name || '',
    category: initialLeftover.category || 'Cooked Food',
    quantity:
      initialLeftover.quantity !== undefined && initialLeftover.quantity !== null
        ? String(initialLeftover.quantity)
        : '',
    unit: initialLeftover.unit || 'bowls',
    dateStored: initialLeftover.dateStored || getTodayIso(),
    useByDate: initialLeftover.useByDate || '',
    notes: initialLeftover.notes || '',
    imageDataUrl: initialLeftover.imageDataUrl || null,
    imageName: initialLeftover.imageName || null,
  }
}

/**
 * Inner form mounted fresh (via key) when the modal opens so state resets cleanly.
 */
function LeftoverFormBody({ initialLeftover, isEditing, onSave, onClose }) {
  const [form, setForm] = useState(() => getInitialFormState(initialLeftover))
  const [errors, setErrors] = useState({})

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  function validate() {
    const nextErrors = {}
    const trimmedName = form.name.trim()

    if (!trimmedName) {
      nextErrors.name = 'Please enter a food or ingredient name.'
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Name should be at least 2 characters.'
    } else if (trimmedName.length > 60) {
      nextErrors.name = 'Name should be 60 characters or fewer.'
    }

    if (!form.category) {
      nextErrors.category = 'Please select a category.'
    }

    const parsedQty = Number(form.quantity)
    if (form.quantity === '' || form.quantity === null) {
      nextErrors.quantity = 'Please enter a quantity.'
    } else if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      nextErrors.quantity = 'Quantity must be a positive number.'
    } else if (parsedQty > 10000) {
      nextErrors.quantity = 'Please enter a realistic quantity (max 10,000).'
    }

    if (!form.unit) {
      nextErrors.unit = 'Please choose a unit.'
    }

    if (!form.dateStored) {
      nextErrors.dateStored = 'Please enter the date stored.'
    }

    if (form.useByDate && form.dateStored && form.useByDate < form.dateStored) {
      nextErrors.useByDate = 'Use-by date cannot be earlier than the date stored.'
    }

    if (form.notes && form.notes.length > 240) {
      nextErrors.notes = 'Please keep notes under 240 characters.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!validate()) return
    onSave(form)
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Food name */}
      <div>
        <label htmlFor="leftover-name" className="mb-1.5 block text-sm font-medium text-ink">
          Food / ingredient name <span className="text-danger">*</span>
        </label>
        <input
          id="leftover-name"
          type="text"
          value={form.name}
          onChange={(event) => updateField('name', event.target.value)}
          placeholder="e.g., Cooked Rice, Roasted Tomatoes, Half Avocado"
          className={`${INPUT_CLASS} ${errors.name ? ERROR_INPUT_CLASS : ''}`}
          autoFocus
        />
        {errors.name && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {errors.name}
          </p>
        )}
      </div>

      {/* Category */}
      <div>
        <label htmlFor="leftover-category" className="mb-1.5 block text-sm font-medium text-ink">
          Category <span className="text-danger">*</span>
        </label>
        <select
          id="leftover-category"
          value={form.category}
          onChange={(event) => updateField('category', event.target.value)}
          className={`${INPUT_CLASS} ${errors.category ? ERROR_INPUT_CLASS : ''}`}
        >
          {LEFTOVER_CATEGORIES.map((category) => (
            <option key={category.id} value={category.id}>
              {category.label}
            </option>
          ))}
        </select>
        {errors.category && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {errors.category}
          </p>
        )}
      </div>

      {/* Quantity + Unit */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="leftover-quantity" className="mb-1.5 block text-sm font-medium text-ink">
            Quantity <span className="text-danger">*</span>
          </label>
          <input
            id="leftover-quantity"
            type="number"
            min="0.01"
            step="any"
            value={form.quantity}
            onChange={(event) => updateField('quantity', event.target.value)}
            placeholder="e.g., 2 or 150"
            className={`${INPUT_CLASS} ${errors.quantity ? ERROR_INPUT_CLASS : ''}`}
          />
          {errors.quantity && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.quantity}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="leftover-unit" className="mb-1.5 block text-sm font-medium text-ink">
            Unit <span className="text-danger">*</span>
          </label>
          <select
            id="leftover-unit"
            value={form.unit}
            onChange={(event) => updateField('unit', event.target.value)}
            className={`${INPUT_CLASS} ${errors.unit ? ERROR_INPUT_CLASS : ''}`}
          >
            {LEFTOVER_UNITS.map((unit) => (
              <option key={unit.value} value={unit.value}>
                {unit.label}
              </option>
            ))}
          </select>
          {errors.unit && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.unit}
            </p>
          )}
        </div>
      </div>

      {/* Dates */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="leftover-stored" className="mb-1.5 block text-sm font-medium text-ink">
            Date stored <span className="text-danger">*</span>
          </label>
          <input
            id="leftover-stored"
            type="date"
            value={form.dateStored}
            onChange={(event) => updateField('dateStored', event.target.value)}
            className={`${INPUT_CLASS} ${errors.dateStored ? ERROR_INPUT_CLASS : ''}`}
          />
          {errors.dateStored && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.dateStored}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="leftover-use-by" className="mb-1.5 block text-sm font-medium text-ink">
            Use-by / expiry date{' '}
            <span className="font-normal text-ink-subtle">(optional)</span>
          </label>
          <input
            id="leftover-use-by"
            type="date"
            value={form.useByDate}
            onChange={(event) => updateField('useByDate', event.target.value)}
            className={`${INPUT_CLASS} ${errors.useByDate ? ERROR_INPUT_CLASS : ''}`}
          />
          {errors.useByDate && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.useByDate}
            </p>
          )}
        </div>
      </div>

      <p className="rounded-xl border border-dashed border-sand bg-cream/60 px-3.5 py-2.5 text-xs text-ink-muted">
        Entered dates are for tracking reminders only. Always check storage conditions and
        the food&apos;s appearance, smell, and texture before eating or cooking.
      </p>

      {/* Notes */}
      <div>
        <label htmlFor="leftover-notes" className="mb-1.5 block text-sm font-medium text-ink">
          Additional notes{' '}
          <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <textarea
          id="leftover-notes"
          rows={2}
          value={form.notes}
          onChange={(event) => updateField('notes', event.target.value)}
          placeholder="e.g., Stored in airtight container on top shelf..."
          className={`${INPUT_CLASS} resize-none ${errors.notes ? ERROR_INPUT_CLASS : ''}`}
        />
        {errors.notes && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {errors.notes}
          </p>
        )}
      </div>

      {/* Image upload */}
      <ImageUploadField
        label="Leftover photo"
        imageDataUrl={form.imageDataUrl}
        imageName={form.imageName}
        onChange={({ imageDataUrl, imageName }) => {
          updateField('imageDataUrl', imageDataUrl)
          updateField('imageName', imageName)
        }}
      />

      {/* Actions */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-sand/80 pt-4 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary">
          {isEditing ? 'Save Changes' : 'Save Leftover'}
        </Button>
      </div>
    </form>
  )
}

/**
 * Reusable modal form for adding or editing a leftover food item.
 */
function LeftoverFormModal({ isOpen, onClose, onSave, initialLeftover = null }) {
  const isEditing = Boolean(initialLeftover)
  const formKey = initialLeftover?.id || 'new'

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Leftover' : 'Add Leftover'}
      subtitle={
        isEditing
          ? 'Update quantity, dates, notes, or photo for this saved item.'
          : 'Log leftovers you want to track and turn into fresh meals.'
      }
      size="lg"
    >
      {isOpen && (
        <LeftoverFormBody
          key={formKey}
          initialLeftover={initialLeftover}
          isEditing={isEditing}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

export default LeftoverFormModal
