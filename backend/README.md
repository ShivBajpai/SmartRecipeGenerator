# Smart Recipe Generator — Backend API

Flask REST API powering the **Smart Recipe Generator** application with **Firebase Firestore**, **Firebase Authentication**, and **Google Gemini AI** (`google-genai`).

---

## 1. Installation

From the repository root:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

---

## 2. Environment Variables

Configure `backend/.env` (never commit `.env` or Firebase service-account JSON files):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `FLASK_ENV` | No | `production` | Runtime environment (`development` or `production`) |
| `FLASK_DEBUG` | No | `False` | Keep `False` in production |
| `PORT` | No | `5000` | Server port |
| `CORS_ORIGIN` | Yes (prod) | `http://localhost:5173` | Allowed frontend origin(s), comma-separated |
| `MAX_IMAGE_SIZE_MB` | No | `5` | Max upload size for `/api/ingredients/identify` |
| `MAX_REQUEST_SIZE_MB` | No | `10` | Global Flask `MAX_CONTENT_LENGTH` limit |
| `FIREBASE_CREDENTIALS_PATH` | Yes | — | Path to Firebase Admin SDK service-account JSON |
| `FIREBASE_PROJECT_ID` | No | — | Firebase project ID (read from JSON if omitted) |
| `GEMINI_API_KEY` | Yes | — | Google AI Studio API key |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model name |
| `GEMINI_TIMEOUT_SECONDS` | No | `30` | Timeout for Gemini API calls |

---

## 3. Running the Backend

### Local Development
```powershell
cd backend
.\venv\Scripts\python.exe app.py
```

### Production (WSGI via `wsgi.py`)
- **Linux / Render / Railway / Cloud hosts:**
  ```bash
  gunicorn --chdir backend wsgi:app --bind 0.0.0.0:${PORT:-5000} --workers 2
  ```
- **Windows production test:** Install `waitress` and run:
  ```powershell
  waitress-serve --port=5000 wsgi:app
  ```

---

## 4. Authentication Process

1. Protected dashboard endpoints (`/api/dashboard`, `/api/favourites`, `/api/history`, `/api/preferences`) **strictly require** a verified Firebase ID token:
   ```http
   Authorization: Bearer <FIREBASE_ID_TOKEN>
   ```
2. Existing resource endpoints (`/api/ingredients`, `/api/leftovers`, `/api/shopping-list`) accept verified `Authorization: Bearer <FIREBASE_ID_TOKEN>` tokens and also retain `X-User-ID` support for local development.
3. User ownership is always derived from the verified UID (never from a `user_id` supplied in the request body). Mismatched body `user_id` values return `403`.

---

## 5. API Endpoints

### Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | None | Basic server health check |
| `GET` | `/api/health/db` | None | Live Firestore connectivity check |

### Smart Ingredient Input
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/ingredients` | Bearer / `X-User-ID` | Add ingredient (`name`, `quantity`, `unit`, `category`, `expiry_date`) |
| `GET` | `/api/ingredients` | Bearer / `X-User-ID` | List user's ingredients |
| `PUT` | `/api/ingredients/{id}` | Bearer / `X-User-ID` | Update an ingredient |
| `DELETE` | `/api/ingredients/{id}` | Bearer / `X-User-ID` | Delete an ingredient |
| `POST` | `/api/ingredients/identify` | Bearer / `X-User-ID` | Identify ingredients from `multipart/form-data` field `image` (no auto-save) |

### AI Recipe Generator
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/recipes/generate` | None | Generate 3 recipes with Python-computed `match_percentage` and `missing_ingredients` |

### Smart Cooking Assistant
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/recipes/substitute` | None | Suggest safe, diet-compliant ingredient substitutes |
| `POST` | `/api/recipes/adjust` | None | Scale recipe quantities in Python (`orig × new / orig`) |
| `POST` | `/api/chat` | None | Ask cooking questions with recipe context via Gemini |

### Leftover Food Manager
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/leftovers` | Bearer / `X-User-ID` | Add leftover item |
| `GET` | `/api/leftovers` | Bearer / `X-User-ID` | List leftovers sorted soonest-expiring first with `expiry_status`, `days_remaining`, and `food_safety_note` |
| `PUT` | `/api/leftovers/{id}` | Bearer / `X-User-ID` | Update leftover item |
| `DELETE` | `/api/leftovers/{id}` | Bearer / `X-User-ID` | Delete leftover item |
| `POST` | `/api/leftovers/recommend` | Bearer / `X-User-ID` | Recommend 3 recipes prioritizing soon-to-expire leftovers |

### Smart Shopping List
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/shopping-list` | Bearer / `X-User-ID` | Compare recipe ingredients against pantry and save missing items |
| `GET` | `/api/shopping-list` | Bearer / `X-User-ID` | List user's shopping list |
| `PATCH` | `/api/shopping-list/{id}` | Bearer / `X-User-ID` | Update boolean `purchased` status |
| `DELETE` | `/api/shopping-list/{id}` | Bearer / `X-User-ID` | Remove shopping list item |

### User Dashboard, Favourites, History & Preferences
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard` | **Bearer required** | User info, stats, recent recipes, favourites, and expiring items |
| `POST` | `/api/favourites` | **Bearer required** | Save a favourite recipe (`409` on duplicate `recipe_id`) |
| `GET` | `/api/favourites` | **Bearer required** | List favourites (newest first) |
| `DELETE` | `/api/favourites/{id}` | **Bearer required** | Remove favourite recipe |
| `POST` | `/api/history` | **Bearer required** | Save a generated recipe to cooking history |
| `GET` | `/api/history` | **Bearer required** | List cooking history (newest first) |
| `GET` | `/api/preferences` | **Bearer required** | Get saved user preferences |
| `PUT` | `/api/preferences` | **Bearer required** | Update `dietary_preference`, `preferred_cuisine`, `default_servings`, `max_cooking_time` |

---

## 6. Consistent JSON Error Format

All errors return:

```json
{
  "success": false,
  "message": "Descriptive error message",
  "error": {
    "code": 400,
    "message": "Descriptive error message"
  }
}
```

Stack traces, API keys, and Firebase credentials are never exposed in responses.

---

## 7. Testing Instructions

```powershell
cd backend
.\venv\Scripts\pytest.exe -v
```

Includes unit and integration tests for health, Firebase initialization, Gemini service, ingredients CRUD & image uploads, recipe generation & matching, cooking assistant & scaling, leftover expiry tracking & recommendations, shopping list unit conversions & deduplication, Firebase ID token auth, dashboard aggregation, CORS, and error formatting.

---

## 8. Deployment Checklist

- Set `FLASK_DEBUG=False` and `FLASK_ENV=production`.
- Set `CORS_ORIGIN` to your deployed React frontend URL(s) (comma-separated).
- Provide `GEMINI_API_KEY` and `FIREBASE_CREDENTIALS_PATH` via host secrets/environment variables (never commit JSON keys).
- Serve via `gunicorn --chdir backend wsgi:app --bind 0.0.0.0:${PORT:-5000} --workers 2`.
- Before public launch, switch `/api/ingredients`, `/api/leftovers`, and `/api/shopping-list` from `extract_user_id` (`X-User-ID` fallback) to strict `@require_auth` once the frontend sends Firebase ID tokens on every request.
