import { API_CONFIG } from "./config";

function baseUrl(): string {
  return API_CONFIG.baseUrl.replace(/\/+$/, "");
}

export type ClaimUsernameResult = {
  clientId: string;
  username: string;
  created: boolean;
};

export class UsernameTakenError extends Error {
  constructor(message = "Username is already taken") {
    super(message);
    this.name = "UsernameTakenError";
  }
}

/**
 * Register / claim a unique username for this device (clientId).
 * Throws UsernameTakenError on 409/403 name conflict.
 */
export async function claimUsername(
  username: string,
  clientId: string,
): Promise<ClaimUsernameResult> {
  const res = await fetch(`${baseUrl()}/usernames`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, clientId }),
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 409 || res.status === 403) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: string }).error)
        : "Username is already taken";
    throw new UsernameTakenError(message);
  }

  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: string }).error)
        : `Could not claim username (${res.status})`;
    throw new Error(message);
  }

  return data as ClaimUsernameResult;
}
