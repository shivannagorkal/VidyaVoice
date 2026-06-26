# Custom JWT Authentication System Implementation Plan

We will replace the Clerk authentication system with a custom JWT authentication architecture. This will include:

1. Short-lived Access Tokens (JWT in memory).
2. Long-lived Refresh Tokens (stored in secure HTTP-only cookies).
3. Automatic silent refresh on page load and request interception.
4. Persistent file-based database storage (`users.json`) on the backend.
5. An elegant custom Email/Password Sign-up & Login UI.

---

## Technical Details & Architecture

### Token Lifecycle & Flow

```mermaid
sequenceDiagram
    participant User as Client Browser
    participant AuthContext as React AuthProvider
    participant API as Express Server

    User->>AuthContext: Enter Credentials / Submit
    AuthContext->>API: POST /api/auth/login
    Note over API: Verify password with bcrypt
    API-->>AuthContext: Set-Cookie: refreshToken (HTTP-Only)<br/>Body: accessToken, user info
    AuthContext->>User: Set user logged in

    Note over User, API: Routine API Request (Access Token valid)
    AuthContext->>API: GET /api/chat (Header: Bearer accessToken)
    API-->>AuthContext: Response

    Note over User, API: Access Token expires / Page Reload
    AuthContext->>API: POST /api/auth/refresh (Cookie: refreshToken)
    Note over API: Verify refreshToken
    API-->>AuthContext: Body: new accessToken
```

### Security Details

- **Access Tokens**: Expiry of 15 minutes, returned in response payload, stored in-memory in the React client.
- **Refresh Tokens**: Expiry of 7 days, stored in an HTTP-only, secure (in production), `sameSite: "lax"` cookie, registered on the server.
- **CORS Config**: Updated to allow credentials (`credentials: true`) and explicitly set the allowed client origin.

---

## Proposed Changes

### Backend (Server)

#### [MODIFY] [package.json](file:///c:/Users/Dell/OneDrive/Documents/AI Voice Agent/vidyavoice/server/package.json)

- Add dependencies: `jsonwebtoken`, `bcryptjs`, `cookie-parser`.

#### [NEW] [users.json](file:///c:/Users/Dell/OneDrive/Documents/AI%20Voice%20Agent/vidyavoice/server/users.json)

- Simple persistent JSON store for users (hashed passwords and metadata).

#### [MODIFY] [index.js](file:///c:/Users/Dell/OneDrive/Documents/AI%20Voice%20Agent/vidyavoice/server/index.js)

- Import `cookie-parser`, `bcryptjs`, and `jsonwebtoken`.
- Configure `cors` with `origin: process.env.CLIENT_URL || "http://localhost:5173"` and `credentials: true`.
- Implement user database helper functions.
- Create `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, and `/api/auth/logout`.
- Implement `authenticateToken` middleware and protect `/api/chat` and `/api/speak`.

---

### Frontend (Client)

#### [MODIFY] [package.json](file:///c:/Users/Dell/OneDrive/Documents/AI Voice Agent/vidyavoice/client/package.json)

- Remove `@clerk/react` dependency.

#### [MODIFY] [main.jsx](file:///c:/Users/Dell/OneDrive/Documents/AI%20Voice%20Agent/vidyavoice/client/src/main.jsx)

- Remove `ClerkProvider` wrapper.
- Import and wrap application in our custom `AuthProvider`.

#### [NEW] [AuthContext.jsx](file:///c:/Users/Dell/OneDrive/Documents/AI%20Voice%20Agent/vidyavoice/client/src/context/AuthContext.jsx)

- Custom React context managing user authentication states (`user`, `token`, `isAuthenticated`, `loading`).
- Handles silent refresh token fetch on mount.
- Provides `login`, `register`, and `logout` functions.
- Exports a custom wrapper for `fetch` that automatically appends the `Authorization: Bearer <token>` header, handles token expiration, calls the refresh endpoint, and retries failed requests.

#### [NEW] [apiClient.js](file:///c:/Users/Dell/OneDrive/Documents/AI%20Voice%20Agent/vidyavoice/client/src/services/apiClient.js)

- A fetch wrapper that handles credentials and access token attachments.

#### [MODIFY] [api.js](file:///c:/Users/Dell/OneDrive/Documents/AI%20Voice%20Agent/vidyavoice/client/src/services/api.js)

- Update backend API calls to use `apiClient` rather than raw `fetch`.

#### [MODIFY] [LoginScreen.jsx](file:///c:/Users/Dell/OneDrive/Documents/AI%20Voice%20Agent/vidyavoice/client/src/components/LoginScreen.jsx)

- Replace Clerk `<SignInButton>` components with a custom login/registration form.
- Provide a toggle state to switch between **Sign In** and **Create Account**.
- Include name, email, and password inputs with custom premium styling matching the current aesthetic (glassmorphism buttons, glowing effects, status feedback).

#### [MODIFY] [UserAvatar.jsx](file:///c:/Users/Dell/OneDrive/Documents/AI%20Voice%20Agent/vidyavoice/client/src/components/UserAvatar.jsx)

- Clean up Clerk imports.
- Utilize the custom `AuthContext` to get the logged-in user profile, avatar initials, and invoke the custom logout handler.

#### [MODIFY] [App.jsx](file:///c:/Users/Dell/OneDrive/Documents/AI%20Voice%20Agent/vidyavoice/client/src/App.jsx)

- Remove Clerk imports (`Show`).
- Rely on the custom `AuthContext` hook (`useAuth()`) to toggle between `<LoginScreen />` and `<MainApp />` based on `isAuthenticated` and `loading` states.

---

## Verification Plan

### Automated Verification

- Run `npm run build` on the client directory to ensure zero compilation or dependency errors.

### Manual Verification

1. **Registration**: Verify creating an account hash/saves password correctly in `users.json`.
2. **Login**: Verify JWT access token is returned, and refresh token cookie is set.
3. **Protected APIs**: Check that `/api/chat` fails with `401 Unauthorized` when not authenticated, and succeeds when authenticated.
4. **Token Refreshing**: Modify the access token expiry to 1 minute to verify that token refreshing triggers seamlessly in the background without user interruption.
5. **Logout**: Verify cookie is cleared, and user returns to Login page.
