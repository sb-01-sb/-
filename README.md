# 林栖 · Personal Space (可自由编辑的个人空间)

A customizable personal website and developer portfolio built with React, TypeScript, Tailwind CSS, Framer Motion, and Firebase. It features a live visual editor drawer, customizable themes and backgrounds, built-in ambient audio playback, modular content sections, local document import, and a public guestbook backed by Cloud Firestore.

## Features

- **Visual Editor Drawer (7 Tabs)**: Live-preview changes before publishing to visitors, with undo/reset support for site configuration.
  - **Appearance (`外观`)**: Light/dark theme mode, custom canvas and accent colors, typography style (`serif` / `sans`), background image with overlay opacity, blur, parallax effect, and section ordering/visibility.
  - **Music (`音乐`)**: Built-in Web Audio ambient soundscapes (`morning_mist`, `rainy_vinyl`, `quiet_tide`) or custom audio URL playback with volume and mute controls.
  - **Profile (`文案`)**: Edit hero copy, location, CTA, metrics, marquee items, about paragraphs, contact email, and footer copyright.
  - **Works (`作品`)**: Create, edit, reorder, toggle visibility, and delete portfolio items with category filtering and a detail lightbox.
  - **Modules (`模块`)**: Manage flexible content blocks supporting `quote`, `split`, `timeline`, and `links` layouts.
  - **Documents (`文档`)**: Import local `.md`, `.txt`, `.json`, `.csv`, and `.html` files (up to 200 KB per file, up to 10 per batch), preview them in a modal viewer, toggle visibility, or convert a document into a page module.
  - **Messages (`留言`)**: Review and moderate public guestbook entries (`共鸣`, `灵感`, `问候`, `合作`) with pin, hide, reply, and delete controls.
- **Public Guestbook**: Visitors can leave messages with a mood tag, name, optional location, and note.
- **Role-Based Access**: Guests can locally preview appearance and music settings, while publishing changes and managing content require Google sign-in as the site owner (or an admin UID listed in the `admins` Firestore collection).

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS 4, Framer Motion, Lucide React
- **Backend / Persistence**: Firebase Authentication (Google Sign-In) & Cloud Firestore
- **Audio**: Custom Web Audio ambient engine (`src/lib/audioEngine.ts`)

## Project Structure

```text
├── firebase-applet-config.json   # Firebase client configuration
├── firebase-blueprint.json       # Firestore schema blueprint
├── firestore.rules               # Firestore security rules
├── security_spec.md              # Security guidelines and rules specification
├── index.html                    # HTML entry point and Google Fonts setup
├── package.json                  # Scripts and dependencies
├── vite.config.ts                # Vite configuration (includes asset copy plugin)
└── src/
    ├── App.tsx                   # Main app layout, state, and Firestore orchestration
    ├── main.tsx                  # React entry point with ErrorBoundary
    ├── index.css                 # Tailwind CSS import, theme variables, and utilities
    ├── assets/images/            # Bundled portfolio & hero images
    ├── components/               # Page sections, modals, player, and editor drawer
    │   └── editor/               # Individual Visual Editor tabs
    ├── data/defaults.ts          # Default site configuration, works, modules, and admin email
    ├── lib/                      # Firebase client, Firestore service, audio engine, doc importer
    └── types/site.ts             # Shared TypeScript interfaces, limits, and sanitizers
```

## Getting Started

### Prerequisites

- Node.js 20+ (or Bun)
- A Firebase project with **Authentication (Google provider)** and **Cloud Firestore** enabled

### Installation

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` if you need runtime variables:

```bash
cp .env.example .env
```

Available variables in `.env.example`:

- `GEMINI_API_KEY` – Optional Gemini API key (never commit real secrets)
- `APP_URL` – Public URL where the app is hosted

### Firebase Setup

1. Update `firebase-applet-config.json` with your own Firebase project settings (`projectId`, `appId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `storageBucket`, `messagingSenderId`, etc.).
2. Update `ADMIN_EMAIL` in `src/data/defaults.ts` to the verified Google email address of the site owner (or add admin UIDs to the `admins/{uid}` collection in Firestore).
3. Deploy `firestore.rules` to your Firestore database (refer to `security_spec.md` and `firebase-blueprint.json` for collection schemas and access rules).
4. Run the app, open the Visual Editor, sign in with Google as the owner, and click **初始化云端** (Initialize Cloud) to seed default works and modules on first run.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port `3000` (`--host=0.0.0.0`) |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Remove build artifacts (`dist`, `server.js`) |

## License

This project is private by default. Add a license of your choice before publishing publicly.
