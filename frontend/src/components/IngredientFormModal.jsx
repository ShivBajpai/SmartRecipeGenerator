import { useState } from 'react'
import { INGREDIENT_CATEGORIES, INGREDIENT_UNITS } from '../utilities/ingredientConstants'
import Button from './Button'
import ImageUploadField from './ImageUploadField'
import Modal from './Modal'

const INPUT_CLASS =
  'w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/15'

const ERROR_INPUT_CLASS =
  'border-danger/70 focus:border-danger focus:ring-danger/15'

function getInitialFormState(initialIngredient) {
  if (!initialIngredient) {
    return {
      name: '',
      category: 'Vegetables',
      quantity: '',
      unit: 'g',
      expiryDate: '',
      imageDataUrl: null,
      imageName: null,
    }
  }

  return {
    name: initialIngredient.name || '',
    category: initialIngredient.category || 'Vegetables',
    quantity:
      initialIngredient.quantity !== undefined && initialIngredient.quantity !== null
        ? String(initialIngredient.quantity)
        : '',
    unit: initialIngredient.unit || 'g',
    expiryDate: initialIngredient.expiryDate || '',
    imageDataUrl: initialIngredient.imageDataUrl || null,
    imageName: initialIngredient.imageName || null,
  }
}

/**
 * Inner form mounted fresh (via key) each time the modal opens,
 * avoiding synchronous setState inside useEffect.
 */
function IngredientFormBody({ initialIngredient, isEditing, onSave, onClose }) {
  const [form, setForm] = useState(() => getInitialFormState(initialIngredient))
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
      nextErrors.name = 'Please enter an ingredient name.'
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Ingredient name should be at least 2 characters.'
    } else if (trimmedName.length > 60) {
      nextErrors.name = 'Ingredient name should be 60 characters or fewer.'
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
      {/* Ingredient name */}
      <div>
        <label htmlFor="ingredient-name" className="mb-1.5 block text-sm font-medium text-ink">
          Ingredient name <span className="text-danger">*</span>
        </label>
        <input
          id="ingredient-name"
          type="text"
          value={form.name}
          onChange={(event) => updateField('name', event.target.value)}
          placeholder="e.g., Fresh Spinach, Paneer, Olive Oil"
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
        <label
          htmlFor="ingredient-category"
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          Category <span className="text-danger">*</span>
        </label>
        <select
          id="ingredient-category"
          value={form.category}
          onChange={(event) => updateField('category', event.target.value)}
          className={`${INPUT_CLASS} ${errors.category ? ERROR_INPUT_CLASS : ''}`}
        >
          {INGREDIENT_CATEGORIES.map((category) => (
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
          <label
            htmlFor="ingredient-quantity"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Quantity <span className="text-danger">*</span>
          </label>
          <input
            id="ingredient-quantity"
            type="number"
            min="0.01"
            step="any"
            value={form.quantity}
            onChange={(event) => updateField('quantity', event.target.value)}
            placeholder="e.g., 250 or 1.5"
            className={`${INPUT_CLASS} ${errors.quantity ? ERROR_INPUT_CLASS : ''}`}
          />
          {errors.quantity && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.quantity}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="ingredient-unit"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Unit <span className="text-danger">*</span>
          </label>
          <select
            id="ingredient-unit"
            value={form.unit}
            onChange={(event) => updateField('unit', event.target.value)}
            className={`${INPUT_CLASS} ${errors.unit ? ERROR_INPUT_CLASS : ''}`}
          >
            {INGREDIENT_UNITS.map((unit) => (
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

      {/* Optional expiry date */}
      <div>
        <label
          htmlFor="ingredient-expiry"
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          Expiry date{' '}
          <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <input
          id="ingredient-expiry"
          type="date"
          value={form.expiryDate}
          onChange={(event) => updateField('expiryDate', event.target.value)}
          className={INPUT_CLASS}
        />
        <p className="mt-1.5 text-xs text-ink-subtle">
          Used for tracking only. Always check ingredient freshness before cooking.
        </p>
      </div>

      {/* Optional image upload */}
      <ImageUploadField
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
          {isEditing ? 'Save Changes' : 'Add to Kitchen'}
        </Button>
      </div>
    </form>
  )
}

/**
 * Reusable modal form for adding a new ingredient or editing an existing one.
 */
function IngredientFormModal({ isOpen, onClose, onSave, initialIngredient = null }) {
  const isEditing = Boolean(initialIngredient)
  const formKey = initialIngredient?.id || 'new'

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Ingredient' : 'Add Ingredient'}
      subtitle={
        isEditing
          ? 'Update quantity, category, expiry date, or photo for this item.'
          : 'Record what is available in your kitchen inventory.'
      }
      size="lg"
    >
      {isOpen && (
        <IngredientFormBody
          key={formKey}
          initialIngredient={initialIngredient}
          isEditing={isEditing}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

export default IngredientFormModal
