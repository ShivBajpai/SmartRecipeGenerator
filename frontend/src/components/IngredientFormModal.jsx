import { useEffect, useRef, useState } from 'react'
import {
  fetchIngredientImageByName,
  IMAGE_PROVIDER_NAME,
  suggestIngredientCategory,
} from '../services/ingredientImageService'
import {
  INGREDIENT_CATEGORIES,
  INGREDIENT_UNITS,
} from '../utilities/ingredientConstants'
import { findDuplicateIngredient } from '../utilities/ingredientHelpers'
import Button from './Button'
import Dropdown from './Dropdown'
import { AlertCircleIcon, RefreshIcon, SparklesIcon, TrashIcon } from './Icons'
import ImageUploadField from './ImageUploadField'
import IngredientThumbnail from './IngredientThumbnail'
import Modal from './Modal'

const INPUT_CLASS =
  'w-full rounded-xl border border-sand bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage-light'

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
      imageUrl: null,
      imageDataUrl: null,
      imageName: null,
      imageSource: 'none',
    }
  }

  const imageSource =
    initialIngredient.imageSource ||
    (initialIngredient.imageDataUrl
      ? 'upload'
      : initialIngredient.imageUrl
        ? 'auto'
        : 'none')

  return {
    name: initialIngredient.name || '',
    category: initialIngredient.category || 'Vegetables',
    quantity:
      initialIngredient.quantity !== undefined && initialIngredient.quantity !== null
        ? String(initialIngredient.quantity)
        : '',
    unit: initialIngredient.unit || 'g',
    expiryDate: initialIngredient.expiryDate || '',
    imageUrl: initialIngredient.imageUrl || null,
    imageDataUrl: initialIngredient.imageDataUrl || null,
    imageName: initialIngredient.imageName || null,
    imageSource,
  }
}

/**
 * Inner form mounted fresh (via key) each time the modal opens,
 * avoiding synchronous setState inside useEffect.
 */
function IngredientFormBody({
  initialIngredient,
  isEditing,
  existingIngredients,
  onSave,
  onClose,
}) {
  const [form, setForm] = useState(() => getInitialFormState(initialIngredient))
  const [errors, setErrors] = useState({})
  const [categoryManuallySet, setCategoryManuallySet] = useState(isEditing)
  const [suggestedCategoryLabel, setSuggestedCategoryLabel] = useState('')
  const [isFetchingImage, setIsFetchingImage] = useState(false)
  const [autoMatchedName, setAutoMatchedName] = useState('')
  const [autoLookupDone, setAutoLookupDone] = useState(false)
  const [showUploadBox, setShowUploadBox] = useState(Boolean(initialIngredient?.imageDataUrl))

  const debounceRef = useRef(null)
  const requestIdRef = useRef(0)

  const duplicateItem = findDuplicateIngredient(
    existingIngredients,
    form.name,
    initialIngredient?.id || null,
  )

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
    }
  }, [])

  function scheduleLiveLookup(nextName, currentCategoryManuallySet, fallbackCategory) {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    const trimmed = nextName.trim()

    if (trimmed.length < 2) {
      requestIdRef.current += 1
      setIsFetchingImage(false)
      setAutoLookupDone(false)
      setAutoMatchedName('')
      setSuggestedCategoryLabel('')
      setForm((prev) => ({
        ...prev,
        imageUrl: null,
        imageSource: prev.imageDataUrl ? 'upload' : 'none',
      }))
      return
    }

    const reqId = ++requestIdRef.current
    setIsFetchingImage(true)
    setAutoLookupDone(false)

    debounceRef.current = window.setTimeout(async () => {
      const suggested = suggestIngredientCategory(trimmed)
      if (!currentCategoryManuallySet && suggested) {
        setSuggestedCategoryLabel(suggested)
        setForm((prev) => ({ ...prev, category: suggested }))
      }

      const match = await fetchIngredientImageByName(trimmed, suggested || fallbackCategory)
      if (reqId !== requestIdRef.current) return

      setIsFetchingImage(false)
      setAutoLookupDone(true)
      setAutoMatchedName(match?.matchedName || '')
      setForm((prev) => ({
        ...prev,
        imageUrl: match?.imageUrl || null,
        imageSource: prev.imageDataUrl
          ? 'upload'
          : match?.imageUrl
            ? 'auto'
            : 'none',
      }))
    }, 450)
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  function handleNameInputChange(nextName) {
    updateField('name', nextName)
    scheduleLiveLookup(nextName, categoryManuallySet, form.category)
  }

  async function handleRestoreAutoImage() {
    setShowUploadBox(false)
    const trimmed = form.name.trim()
    setForm((prev) => ({
      ...prev,
      imageDataUrl: null,
      imageName: null,
      imageSource: prev.imageUrl ? 'auto' : 'none',
    }))

    if (!form.imageUrl && trimmed.length >= 2) {
      setIsFetchingImage(true)
      const match = await fetchIngredientImageByName(trimmed, form.category)
      setIsFetchingImage(false)
      setAutoLookupDone(true)
      setAutoMatchedName(match?.matchedName || '')
      setForm((prev) => ({
        ...prev,
        imageUrl: match?.imageUrl || null,
        imageSource: match?.imageUrl ? 'auto' : 'none',
      }))
    }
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

  const imageStatusLabel = form.imageDataUrl
    ? 'Your uploaded photo'
    : form.imageUrl
      ? `Auto-matched${autoMatchedName ? `: ${autoMatchedName}` : ''}`
      : autoLookupDone
        ? 'No exact match · Category placeholder'
        : 'Type a name for live preview'

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Live Ingredient Preview Banner */}
      <div className="flex flex-col gap-3.5 rounded-2xl border border-sand bg-soft-blue/70 p-3.5 sm:flex-row sm:items-center">
        <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-2xl border border-sand bg-white sm:h-24 sm:w-24">
          <IngredientThumbnail
            name={form.name}
            category={form.category}
            imageDataUrl={form.imageDataUrl}
            imageUrl={form.imageUrl}
            autoFetch={isEditing && !autoLookupDone && !form.imageDataUrl && !form.imageUrl}
            className="h-full w-full"
            iconSizeClass="h-6 w-6"
          />
          {isFetchingImage && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-[1px]">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-sage border-t-transparent" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-sand bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink">
              <SparklesIcon className="h-3 w-3 text-apricot" />
              {isFetchingImage ? 'Finding best photo…' : imageStatusLabel}
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            {form.imageDataUrl
              ? 'Custom uploads always take priority over auto-matched ingredient images.'
              : `Matching ingredient photos load automatically via ${IMAGE_PROVIDER_NAME}.`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowUploadBox((prev) => !prev)}
            >
              {form.imageDataUrl
                ? 'Change Uploaded Photo'
                : showUploadBox
                  ? 'Hide Upload Box'
                  : 'Upload Custom Photo'}
            </Button>
            {form.imageDataUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRestoreAutoImage}
              >
                <RefreshIcon className="h-3.5 w-3.5" />
                <span>Restore Auto Photo</span>
              </Button>
            )}
            {!form.imageDataUrl && form.imageUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    imageUrl: null,
                    imageSource: 'none',
                  }))
                }
                className="text-danger hover:bg-danger-light hover:text-danger"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                <span>Clear</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Ingredient name */}
      <div>
        <label htmlFor="ingredient-name" className="mb-1.5 block text-sm font-medium text-ink">
          Ingredient name <span className="text-danger">*</span>
        </label>
        <input
          id="ingredient-name"
          type="text"
          value={form.name}
          onChange={(event) => handleNameInputChange(event.target.value)}
          placeholder="e.g., Fresh Spinach, Green Chilli, Coriander Leaves"
          className={`${INPUT_CLASS} ${errors.name ? ERROR_INPUT_CLASS : ''}`}
          autoFocus
        />
        {errors.name && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {errors.name}
          </p>
        )}
        {!errors.name && duplicateItem && (
          <p
            role="status"
            className="mt-1.5 flex items-center gap-1.5 rounded-xl border border-amber/25 bg-amber-light px-3 py-1.5 text-xs font-medium text-amber"
          >
            <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" />
            <span>
              &ldquo;{duplicateItem.name}&rdquo; is already in your pantry ({duplicateItem.quantity}{' '}
              {duplicateItem.unit}). Consider editing it instead of adding a duplicate.
            </span>
          </p>
        )}
      </div>

      {/* Category */}
      <div>
        <label
          htmlFor="ingredient-category"
          className="mb-1.5 flex items-center justify-between text-sm font-medium text-ink"
        >
          <span>
            Category <span className="text-danger">*</span>
          </span>
          {!categoryManuallySet && suggestedCategoryLabel && (
            <span className="text-[11px] font-medium text-ink-muted">
              Auto-suggested: {suggestedCategoryLabel}
            </span>
          )}
        </label>
        <Dropdown
          id="ingredient-category"
          value={form.category}
          onChange={(val) => {
            setCategoryManuallySet(true)
            updateField('category', val)
          }}
          options={INGREDIENT_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
          hasError={Boolean(errors.category)}
          ariaLabel="Ingredient category"
        />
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
          <Dropdown
            id="ingredient-unit"
            value={form.unit}
            onChange={(val) => updateField('unit', val)}
            options={INGREDIENT_UNITS}
            searchable
            searchPlaceholder="Search unit..."
            hasError={Boolean(errors.unit)}
            ariaLabel="Ingredient unit"
          />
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

      {/* Optional custom image upload (collapsible so form stays clean) */}
      {showUploadBox && (
        <ImageUploadField
          imageDataUrl={form.imageDataUrl}
          imageName={form.imageName}
          onChange={({ imageDataUrl, imageName }) => {
            setForm((prev) => ({
              ...prev,
              imageDataUrl,
              imageName,
              imageSource: imageDataUrl
                ? 'upload'
                : prev.imageUrl
                  ? 'auto'
                  : 'none',
            }))
          }}
        />
      )}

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
function IngredientFormModal({
  isOpen,
  onClose,
  onSave,
  initialIngredient = null,
  existingIngredients = [],
}) {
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
          : 'Type an ingredient name to automatically match its category and photo.'
      }
      size="lg"
    >
      {isOpen && (
        <IngredientFormBody
          key={formKey}
          initialIngredient={initialIngredient}
          isEditing={isEditing}
          existingIngredients={existingIngredients}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Modal>
  )
}

export default IngredientFormModal
