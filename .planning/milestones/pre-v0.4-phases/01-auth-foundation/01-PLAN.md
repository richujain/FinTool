# Phase 1: Auth & Foundation

This phase establishes the foundational infrastructure of FinanceFlow. We will integrate Firebase for authentication, create the login and registration pages using our existing premium Apple-style UI components, implement an auth guard to protect private routes, and initialize the PWA configuration for mobile installability.

## User Review Required
> [!IMPORTANT]
> **Firebase Project Configuration**
> I will install the `firebase` npm package, but you will need to provide your Firebase config object (API Key, Project ID, etc.) to fully connect the app to your Firebase project. Please make sure you have created a Firebase project and enabled **Email/Password** and **Google Sign-In** authentication providers in your Firebase console.

## Open Questions
> [!NOTE]
> Do you have a specific icon or logo asset you would like to use for the PWA manifest and splash screens, or should I generate a placeholder "Apple-like" finance icon for now?

## Proposed Changes

### Configuration & Dependencies
#### [MODIFY] [package.json](file:///home/sayone-303/Documents/Projects/POC/my-app/package.json)
- Add `firebase` package to dependencies.
- Add `react-router-dom` for routing.

### Firebase Setup
#### [NEW] [src/lib/firebase.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/lib/firebase.js)
- Initialize the Firebase App.
- Export `auth`, `db`, and `storage` instances.
- Include a placeholder configuration object that you can replace with your actual keys.

### Authentication Provider & Routing
#### [NEW] [src/context/AuthContext.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/context/AuthContext.js)
- Manage global user authentication state.
- Expose login, register, googleSignIn, and logout functions.
- Setup `onAuthStateChanged` listener.

#### [NEW] [src/components/layout/AuthGuard.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/components/layout/AuthGuard.js)
- Wrapper component that redirects unauthenticated users to `/login`.

#### [MODIFY] [src/App.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/App.js)
- Wrap application with `AuthProvider`.
- Configure `react-router-dom` to handle `/login`, `/register`, and `/dashboard` routes.
- Protect the `/dashboard` route with `AuthGuard`.

### UI Components (Pages)
#### [NEW] [src/pages/Login.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/pages/Login.js)
- Premium, Apple-style login form with Email/Password fields.
- Google Sign-In button with `lucide-react` icon.
- Smooth `framer-motion` page entrance.

#### [NEW] [src/pages/Register.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/pages/Register.js)
- Premium, Apple-style registration form (Name, Email, Password).
- Google Sign-In fallback.
- Smooth `framer-motion` page entrance.

### PWA Configuration
#### [MODIFY] [public/manifest.json](file:///home/sayone-303/Documents/Projects/POC/my-app/public/manifest.json)
- Update name to "FinanceFlow".
- Configure theme color, background color, and `standalone` display mode.

#### [MODIFY] [src/index.js](file:///home/sayone-303/Documents/Projects/POC/my-app/src/index.js)
- Register the default CRA service worker to enable offline caching.

## Verification Plan
### Automated Tests
- Build verification (`npm run build`) to ensure all new dependencies and routes compile without warnings.

### Manual Verification
- Start the development server and verify redirection (e.g., navigating to `/dashboard` while logged out pushes the user back to `/login`).
- Verify the UI aesthetics match the premium Apple-style requirement using the browser subagent.
- Provide instructions to the user on how to plug in their Firebase keys and test the full Google Sign-In flow locally.
