"""Pure Python shopping list generation and unit-aware quantity comparison."""

from typing import Any

from services.recipe_service import _normalize_name

# Canonical unit aliases
UNIT_ALIASES: dict[str, str] = {
    "": "piece",
    "piece": "piece",
    "pieces": "piece",
    "pc": "piece",
    "pcs": "piece",
    "unit": "piece",
    "units": "piece",
    "g": "g",
    "gram": "g",
    "grams": "g",
    "kg": "kg",
    "kilogram": "kg",
    "kilograms": "kg",
    "ml": "ml",
    "milliliter": "ml",
    "milliliters": "ml",
    "millilitre": "ml",
    "millilitres": "ml",
    "l": "l",
    "liter": "l",
    "liters": "l",
    "litre": "l",
    "litres": "l",
    "cup": "cup",
    "cups": "cup",
    "tsp": "tsp",
    "teaspoon": "tsp",
    "teaspoons": "tsp",
    "tbsp": "tbsp",
    "tablespoon": "tbsp",
    "tablespoons": "tbsp",
}

# Conversion factors to a shared base unit within each physical dimension
UNIT_CONVERSIONS: dict[str, tuple[str, float]] = {
    "g": ("mass", 1.0),
    "kg": ("mass", 1000.0),
    "ml": ("volume", 1.0),
    "l": ("volume", 1000.0),
}


def normalize_unit(unit: str | None) -> str:
    """Normalize a unit string to a canonical form."""
    cleaned = (unit or "").strip().lower()
    return UNIT_ALIASES.get(cleaned, cleaned)


def _clean_number(value: float) -> int | float:
    """Round to 2 decimal places and return int if whole number."""
    rounded = round(float(value), 2)
    return int(rounded) if rounded.is_integer() else rounded


def _subtract_compatible_quantity(
    required_qty: float,
    required_unit: str,
    available_qty: float,
    available_unit: str,
) -> tuple[bool, int | float | None]:
    """
    Attempt to subtract available_qty from required_qty when units are compatible.

    Returns (is_compatible, remaining_needed_in_required_unit).
    If incompatible, returns (False, None) so callers handle conservatively.
    """
    req_norm = normalize_unit(required_unit)
    avail_norm = normalize_unit(available_unit)

    if req_norm == avail_norm:
        remaining = max(0.0, required_qty - available_qty)
        return True, _clean_number(remaining)

    req_conv = UNIT_CONVERSIONS.get(req_norm)
    avail_conv = UNIT_CONVERSIONS.get(avail_norm)
    if req_conv and avail_conv and req_conv[0] == avail_conv[0]:
        req_base = required_qty * req_conv[1]
        avail_base = available_qty * avail_conv[1]
        remaining_base = max(0.0, req_base - avail_base)
        remaining_in_req = remaining_base / req_conv[1]
        return True, _clean_number(remaining_in_req)

    return False, None


def calculate_missing_shopping_items(
    recipe_ingredients: list[dict[str, Any]],
    pantry_ingredients: list[dict[str, Any]],
    existing_shopping_items: list[dict[str, Any]] | None = None,
    recipe_id: str | None = None,
) -> tuple[list[dict[str, Any]], list[tuple[str, dict[str, Any]]]]:
    """
    Compare recipe requirements against pantry stock in Python (no AI).

    Returns:
      - to_create: list of new shopping list item dicts to add
      - to_update: list of (existing_item_id, update_fields) tuples for merging
                   quantities into existing unpurchased items to avoid duplicates
    """
    pantry_by_name: dict[str, list[dict[str, Any]]] = {}
    for item in pantry_ingredients:
        name = str(item.get("name") or "").strip()
        if not name:
            continue
        key = _normalize_name(name)
        pantry_by_name.setdefault(key, []).append(item)

    existing_by_key: dict[tuple[str, str], dict[str, Any]] = {}
    for existing in (existing_shopping_items or []):
        if existing.get("purchased") is True:
            continue
        ex_name = str(existing.get("name") or "").strip()
        ex_unit = normalize_unit(existing.get("unit"))
        if ex_name and existing.get("id"):
            existing_by_key[(_normalize_name(ex_name), ex_unit)] = existing

    to_create: list[dict[str, Any]] = []
    to_update: list[tuple[str, dict[str, Any]]] = []

    for req in recipe_ingredients:
        req_name = str(req["name"]).strip()
        req_qty = float(req["quantity"])
        req_unit = str(req.get("unit") or "").strip()
        req_key = _normalize_name(req_name)

        matches = pantry_by_name.get(req_key, [])
        needed_qty: int | float = _clean_number(req_qty)
        note: str | None = None

        if matches:
            compatible_found = False
            remaining: float = req_qty

            for pantry_item in matches:
                p_qty_raw = pantry_item.get("quantity")
                if isinstance(p_qty_raw, bool) or not isinstance(p_qty_raw, (int, float)):
                    continue
                is_compat, after_sub = _subtract_compatible_quantity(
                    remaining,
                    req_unit,
                    float(p_qty_raw),
                    str(pantry_item.get("unit") or ""),
                )
                if is_compat and after_sub is not None:
                    compatible_found = True
                    remaining = float(after_sub)
                    if remaining <= 0:
                        break

            if compatible_found:
                needed_qty = _clean_number(remaining)
            else:
                # Incompatible units: handle conservatively without inaccurate conversion
                first = matches[0]
                note = (
                    f"Unit mismatch with pantry stock "
                    f"({first.get('quantity')} {first.get('unit', '')}). "
                    f"Please verify needed quantity."
                )

        if needed_qty <= 0:
            continue

        # Avoid duplicate unpurchased shopping list items with same name & canonical unit
        dedup_key = (req_key, normalize_unit(req_unit))
        existing_item = existing_by_key.get(dedup_key)

        if existing_item is not None:
            existing_recipe_ids = existing_item.get("recipe_ids") or []
            if recipe_id and recipe_id in existing_recipe_ids:
                # Already added for this exact recipe; skip duplicate
                continue

            old_qty = float(existing_item.get("quantity") or 0)
            merged_qty = _clean_number(old_qty + float(needed_qty))
            updates: dict[str, Any] = {"quantity": merged_qty}
            if recipe_id:
                updates["recipe_ids"] = [*existing_recipe_ids, recipe_id]
            if note:
                updates["note"] = note
            to_update.append((existing_item["id"], updates))
            existing_item["quantity"] = merged_qty
            if recipe_id:
                existing_item["recipe_ids"] = updates["recipe_ids"]
            continue

        new_item: dict[str, Any] = {
            "name": req_name,
            "quantity": needed_qty,
            "unit": req_unit or "piece",
            "purchased": False,
        }
        if recipe_id:
            new_item["recipe_ids"] = [recipe_id]
        if note:
            new_item["note"] = note

        to_create.append(new_item)
        existing_by_key[dedup_key] = {**new_item, "id": ""}

    return to_create, to_update
