let accessToken = "";
let authFailureHandler = null;

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

export const setAccessToken = (token) => {
  accessToken = token;
};

export const getAccessToken = () => {
  return accessToken;
};

export const registerAuthFailureHandler = (handler) => {
  authFailureHandler = handler;
};

/**
 * Custom fetch wrapper to handle request interception, 
 * sending authorization headers, credentials support, and automatic token refreshing.
 */
export async function apiClient(endpoint, options = {}) {
  options.headers = options.headers || {};
  
  // Set credentials for HTTP-only cookie access (required for cross-site refresh cookies)
  options.credentials = "include";

  if (accessToken) {
    options.headers["Authorization"] = `Bearer ${accessToken}`;
  }

  // Ensure JSON requests set content type
  if (options.body && typeof options.body === "string" && !options.headers["Content-Type"]) {
    options.headers["Content-Type"] = "application/json";
  }

  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE}${endpoint}`;

  try {
    let response = await fetch(url, options);

    // If access token is expired/unauthorized, try to refresh
    if ((response.status === 401 || response.status === 403) && !options._retry) {
      options._retry = true;
      
      const refreshUrl = `${API_BASE}/api/v2/auth/refresh`;
      try {
        const refreshResponse = await fetch(refreshUrl, {
          method: "POST",
          credentials: "include"
        });

        if (refreshResponse.ok) {
          const data = await refreshResponse.json();
          accessToken = data.accessToken;
          
          // Retry the request with the new token
          options.headers["Authorization"] = `Bearer ${accessToken}`;
          response = await fetch(url, options);
        } else {
          // Refresh failed (user is logged out / session expired)
          accessToken = "";
          if (authFailureHandler) {
            authFailureHandler();
          }
        }
      } catch (err) {
        console.error("Token refresh failed:", err);
        accessToken = "";
        if (authFailureHandler) {
          authFailureHandler();
        }
      }
    }

    return response;
  } catch (err) {
    console.error("API request failed:", err);
    throw err;
  }
}
