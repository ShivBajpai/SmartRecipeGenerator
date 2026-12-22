import { useState } from 'react'
import {
  CURRENCY_SYMBOL,
  SHOPPING_CATEGORIES,
  SHOPPING_UNITS,
} from '../utilities/shoppingConstants'
import Button from './Button'
import Modal from './Modal'

const INPUT_CLASS =
  'w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/15'

const ERROR_INPUT_CLASS =
  'border-danger/70 focus:border-danger focus:ring-danger/15'

function getInitialFormState(initialItem) {
  if (!initialItem) {
    return {
      name: '',
      category: 'Vegetables',
      quantity: '1',
      unit: 'pieces',
      estimatedPrice: '',
      notes: '',
    }
  }

  return {
    name: initialItem.name || '',
    category: initialItem.category || 'Others',
    quantity:
      initialItem.quantity !== undefined && initialItem.quantity !== null
        ? String(initialItem.quantity)
        : '1',
    unit: initialItem.unit || 'pieces',
    estimatedPrice:
      typeof initialItem.estimatedPrice === 'number'
        ? String(initialItem.estimatedPrice)
        : '',
    notes: initialItem.notes || '',
  }
}

function ShoppingFormBody({ initialItem, isEditing, onSave, onClose }) {
  const [form, setForm] = useState(() => getInitialFormState(initialItem))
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
      nextErrors.name = 'Please enter an item name.'
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Item name should be at least 2 characters.'
    } else if (trimmedName.length > 60) {
      nextErrors.name = 'Item name should be 60 characters or fewer.'
    }

    if (!form.category) {
      nextErrors.category = 'Please choose a category.'
    }

    const parsedQty = Number(form.quantity)
    if (form.quantity === '' || form.quantity === null) {
      nextErrors.quantity = 'Please enter a quantity.'
    } else if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      nextErrors.quantity = 'Quantity must be a positive number.'
    } else if (parsedQty > 10000) {
      nextErrors.quantity = 'Please enter a realistic quantity.'
    }

    if (!form.unit) {
      nextErrors.unit = 'Please choose a unit.'
    }

    if (form.estimatedPrice !== '') {
      const parsedPrice = Number(form.estimatedPrice)
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        nextErrors.estimatedPrice = 'Price must be 0 or higher.'
      } else if (parsedPrice > 100000) {
        nextErrors.estimatedPrice = 'Please enter a realistic estimated price.'
      }
    }

    if (form.notes && form.notes.length > 200) {
      nextErrors.notes = 'Keep notes under 200 characters.'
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
      {/* Name */}
      <div>
        <label htmlFor="shop-name" className="mb-1.5 block text-sm font-medium text-ink">
          Item name <span className="text-danger">*</span>
        </label>
        <input
          id="shop-name"
          type="text"
          value={form.name}
          onChange={(event) => updateField('name', event.target.value)}
          placeholder="e.g., Garlic, Mozzarella Cheese, Olive Oil"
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
        <label htmlFor="shop-category" className="mb-1.5 block text-sm font-medium text-ink">
          Category <span className="text-danger">*</span>
        </label>
        <select
          id="shop-category"
          value={form.category}
          onChange={(event) => updateField('category', event.target.value)}
          className={`${INPUT_CLASS} ${errors.category ? ERROR_INPUT_CLASS : ''}`}
        >
          {SHOPPING_CATEGORIES.map((category) => (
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
          <label htmlFor="shop-quantity" className="mb-1.5 block text-sm font-medium text-ink">
            Quantity <span className="text-danger">*</span>
          </label>
          <input
            id="shop-quantity"
            type="number"
            min="0.01"
            step="any"
            value={form.quantity}
            onChange={(event) => updateField('quantity', event.target.value)}
            className={`${INPUT_CLASS} ${errors.quantity ? ERROR_INPUT_CLASS : ''}`}
          />
          {errors.quantity && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.quantity}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="shop-unit" className="mb-1.5 block text-sm font-medium text-ink">
            Unit <span className="text-danger">*</span>
          </label>
          <select
            id="shop-unit"
            value={form.unit}
            onChange={(event) => updateField('unit', event.target.value)}
            className={`${INPUT_CLASS} ${errors.unit ? ERROR_INPUT_CLASS : ''}`}
          >
            {SHOPPING_UNITS.map((unit) => (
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

      {/* Optional estimated price */}
      <div>
        <label htmlFor="shop-price" className="mb-1.5 block text-sm font-medium text-ink">
          Estimated price ({CURRENCY_SYMBOL}){' '}
          <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <input
          id="shop-price"
          type="number"
          min="0"
          step="0.01"
          value={form.estimatedPrice}
          onChange={(event) => updateField('estimatedPrice', event.target.value)}
          placeholder="e.g., 120"
          className={`${INPUT_CLASS} ${errors.estimatedPrice ? ERROR_INPUT_CLASS : ''}`}
        />
        {errors.estimatedPrice && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {errors.estimatedPrice}
          </p>
        )}
      </div>

      {/* Optional notes */}
      <div>
        <label htmlFor="shop-notes" className="mb-1.5 block text-sm font-medium text-ink">
          Notes <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <textarea
          id="shop-notes"
          rows={2}
          value={form.notes}
          onChange={(event) => updateField('notes', event.target.value)}
          placeholder="e.g., Prefer organic or unsalted..."
          className={`${INPUT_CLASS} resize-none ${errors.notes ? ERROR_INPUT_CLASS : ''}`}
        />
        {errors.notes && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {errors.notes}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-sand/80 pt-4 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary">
          {isEditing ? 'Save Changes' : 'Add to List'}
        </Button>
      </div>
    </form>
  )
}

function ShoppingFormModal({ isOpen, onClose, onSave, initialItem = null }) {
  const isEditing = Boolean(initialItem)
  const formKey = initialItem?.id || 'new'

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Shopping Item' : 'Add Shopping Item'}
      subtitle={
        isEditing
          ? 'Adjust quantity, category, notes, or estimated cost.'
          : 'Add groceries or household items to pick up on your next trip.'
      }
      size="md"
    >
      {isOpen && (
        <ShoppingFormBody
          key={formKey}
          initialItem={initialItem}
          isEditing={isEditing}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

export default ShoppingFormModal
