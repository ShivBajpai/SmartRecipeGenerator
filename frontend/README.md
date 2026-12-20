# Smart Recipe Generator (Frontend)

Responsive frontend for the **Smart Recipe Generator** college project, built with **React.js**, **Vite**, **JavaScript**, and **Tailwind CSS**.

## Modules

1. **Smart Ingredient Input** (`/ingredients`) — manual entry, category selection, and image upload.
2. **AI Recipe Generator** (`/recipes`) — recipe suggestions by ingredients, cuisine, dietary preferences, and cooking time.
3. **Smart Cooking Assistant** (`/assistant`) — step-by-step instructions, substitutions, serving adjustments, and chatbot interface.
4. **Leftover Food Manager** (`/leftovers`) — manage leftovers and ingredients nearing expiry.
5. **Smart Shopping List** (`/shopping-list`) — identify missing ingredients and create shopping lists.
6. **User Dashboard** (`/dashboard`) — favourites, cooking history, preferences, and kitchen inventory.

## Folder Structure

```text
src/
├── assets/       # Static images, logos, and media
├── components/   # Reusable UI components (Button, Loader, Navbar, Layout, ModulePlaceholder)
├── hooks/        # Reusable custom React hooks (useToggle)
├── pages/        # Route-level pages (Home, 6 module placeholders, NotFound)
├── services/     # Backend API configuration (Axios instance in apiClient.js)
└── utilities/    # Shared constants and helper functions (navigation.js)
```

## Running the Project

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

Lint the code:

```bash
npm run lint
```

## Backend Configuration

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` when your backend team shares the server URL. Do not place secret API keys in `VITE_*` variables because they are exposed to the browser.
