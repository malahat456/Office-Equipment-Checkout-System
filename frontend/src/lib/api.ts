
const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Turn an API error body, including per-field validation errors, into text.
function errorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;

  const body = data as Record<string, unknown>;
  const direct = body.error || body.message || body.detail;
  const messages = (direct ? [direct] : Object.values(body))
    .flat()
    .filter((value): value is string => typeof value === "string");

  return messages.join(" ") || fallback;
}

// ==================== USER ====================

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: "employee" | "staff";
}

export interface LoginResponse {
  token: string;
  user: User;
}

export async function loginUser(
  email: string,
  password: string
): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/accounts/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || data.message || data.detail || "Login failed"
    );
  }

  return data as LoginResponse;
}

export async function signupUser(
  fullName: string,
  email: string,
  password: string
): Promise<void> {
  const response = await fetch(`${API_URL}/accounts/signup/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ full_name: fullName, email, password }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(errorMessage(data, "Unable to create your account."));
  }
}

// False only when the server says the saved login is no longer valid.
export async function isSessionValid(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/accounts/profile/`, {
      cache: "no-store",
      headers: { Authorization: `Token ${localStorage.getItem("token")}` },
    });

    return response.status !== 401;
  } catch {
    return true;
  }
}

// ==================== EQUIPMENT ====================

export interface Equipment {
  id: number;
  asset_tag: string;
  name: string;
  category: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export async function getEquipment(): Promise<Equipment[]> {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Authentication token not found. Please login again.");
  }

  const response = await fetch(`${API_URL}/inventory/`, {
    method: "GET",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Failed to fetch equipment");
  }

  return data as Equipment[];
}

export async function getEquipmentItem(
  equipmentId: string
): Promise<Equipment> {
  const response = await fetch(`${API_URL}/inventory/${equipmentId}/`, {
    cache: "no-store",
    headers: { Authorization: `Token ${localStorage.getItem("token")}` },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(errorMessage(data, "Unable to load this item."));
  }

  return data as Equipment;
}

// ==================== LOAN REQUEST INTERFACE ====================

export interface LoanRequest {
  id: number;
  employee: number;
  equipment: number;
  note: string;
  status: string;
  requested_at: string;
  approved_at: string | null;
  picked_up_at: string | null;
  due_at: string | null;
  returned_at: string | null;
  return_condition_note: string;
  rejection_reason: string;
  cancellation_reason: string;
  processed_by: number | null;
  employee_name?: string;
  employee_email?: string;
  asset_tag?: string;
  equipment_name?: string;
  equipment_status?: string;
  processed_by_name?: string | null;
}

// ==================== EMPLOYEE REQUESTS ====================

export async function getMyRequests(): Promise<LoanRequest[]> {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Authentication token not found. Please login again.");
  }

  const response = await fetch(`${API_URL}/loans/my-requests/`, {
    method: "GET",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Failed to fetch loan requests");
  }

  return data as LoanRequest[];
}

// ==================== CREATE LOAN REQUEST ====================

export async function createLoanRequest(
  equipmentId: number,
  note: string
) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}/loans/requests/create/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({
      equipment: equipmentId,
      note,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || data.message || data.detail || "Request failed"
    );
  }

  return data;
}

// ==================== CANCEL LOAN REQUEST ====================
// Employees cancel their own requests; staff cancel reservations before pickup.

export async function cancelLoanRequest(
  requestId: number,
  reason = ""
) {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Authentication token not found. Please login again.");
  }

  const response = await fetch(`${API_URL}/loans/${requestId}/cancel/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({
      cancellation_reason: reason,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      data.detail ||
      "Unable to cancel this request."
    );
  }

  return data;
}

// ==================== STAFF ALL REQUESTS ====================

export async function getAllRequests(): Promise<LoanRequest[]> {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Authentication token not found. Please login again.");
  }

  const response = await fetch(`${API_URL}/loans/all-requests/`, {
    method: "GET",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.message ||
      data.detail ||
      "Failed to fetch all requests"
    );
  }

  return data as LoanRequest[];
}

// ==================== APPROVE LOAN REQUEST ====================

export async function approveLoanRequest(requestId: number) {
  const token = localStorage.getItem("token");

  const response = await fetch(
    `${API_URL}/loans/${requestId}/approve/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || data.message || data.detail || "Approval failed"
    );
  }

  return data;
}

// ==================== REJECT LOAN REQUEST ====================

export async function rejectLoanRequest(
  requestId: number,
  reason: string
) {
  const token = localStorage.getItem("token");

  const response = await fetch(
    `${API_URL}/loans/${requestId}/reject/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify({
        rejection_reason: reason,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || data.message || data.detail || "Rejection failed"
    );
  }

  return data;
}

// ==================== CHECKOUT / PICKUP EQUIPMENT ====================

export async function pickupLoanRequest(
  requestId: number,
  dueAt: string
) {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Authentication token not found. Please login again.");
  }

  const response = await fetch(`${API_URL}/loans/${requestId}/pickup/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({ due_at: dueAt }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || data.message || data.detail || "Checkout failed"
    );
  }

  return data;
}

// ==================== RETURN EQUIPMENT ====================

export async function returnLoanRequest(
  requestId: number,
  conditionNote: string,
  damaged: boolean
) {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Authentication token not found. Please login again.");
  }

  const response = await fetch(`${API_URL}/loans/${requestId}/return/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({
      return_condition_note: conditionNote,
      damaged,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || data.message || data.detail || "Return failed"
    );
  }

  return data;
}

// ==================== CREATE EQUIPMENT ====================

export async function createEquipment(equipmentData: {
  asset_tag: string;
  name: string;
  category: string;
  description: string;
}) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}/inventory/create/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify(equipmentData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(errorMessage(data, "Failed to create equipment"));
  }

  return data;
}

// ==================== UPDATE EQUIPMENT ====================

export async function updateEquipment(
  equipmentId: number,
  equipmentData: {
    asset_tag: string;
    name: string;
    category: string;
    description: string;
  }
) {
  const token = localStorage.getItem("token");

  const response = await fetch(
    `${API_URL}/inventory/${equipmentId}/update/`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify(equipmentData),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(errorMessage(data, "Failed to update equipment"));
  }

  return data;
}

// ==================== AUTHENTICATION ====================

export async function logoutUser() {
  const token = localStorage.getItem("token");

  if (!token) {
    localStorage.removeItem("user");
    return;
  }

  const response = await fetch(`${API_URL}/accounts/logout/`, {
    method: "POST",
    headers: {
      Authorization: `Token ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok && response.status !== 401) {
    throw new Error(
      data.error ||
      data.detail ||
      "Server logout failed. Please try again."
    );
  }

  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

// ==================== PASSWORD RESET REQUEST ====================

export async function requestPasswordReset(email: string) {
  if (!API_URL) {
    throw new Error("API URL is not configured.");
  }

  const response = await fetch(`${API_URL}/accounts/password-reset/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || data.detail || "Unable to request password reset"
    );
  }

  return data;
}

// ==================== PASSWORD RESET CONFIRM ====================

export async function confirmPasswordReset(
  uid: string,
  token: string,
  newPassword: string,
  confirmPassword: string
) {
  if (!API_URL) {
    throw new Error("API URL is not configured.");
  }

  const cleanUid = uid.trim();
  const cleanToken = token.trim();

  if (!cleanUid || !cleanToken) {
    throw new Error("Invalid or expired password reset link.");
  }

  // The token is already Base64URL encoded by Django.
  // Do not decode or encode it again here.
  if (!/^[A-Za-z0-9_-]+$/.test(cleanToken)) {
    throw new Error(
      "The reset link appears to be corrupted. Please request a new one."
    );
  }

  const response = await fetch(
    `${API_URL}/accounts/password-reset/confirm/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        uid: cleanUid,
        token: cleanToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      }),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data.error ||
      data.detail ||
      data.confirm_password?.[0] ||
      data.new_password?.[0] ||
      "Password reset failed.";

    throw new Error(
      Array.isArray(message) ? message.join(" ") : message
    );
  }

  return data;
}

// ==================== REQUEST HISTORY ====================

export interface RequestHistoryEntry {
  id: number;
  loan_request: number;
  action: string;
  performed_by: number | null;
  performed_by_name: string | null;
  employee_name: string;
  details: string;
  created_at: string;
}

export async function getRequestHistory(
  requestId: number
): Promise<RequestHistoryEntry[]> {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Please login again.");
  }

  const response = await fetch(
    `${API_URL}/loans/${requestId}/history/`,
    {
      headers: {
        Authorization: `Token ${token}`,
      },
      cache: "no-store",
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || data.detail || "Unable to load request history"
    );
  }

  return data as RequestHistoryEntry[];
}

export async function getEquipmentHistory(
  equipmentId: string
): Promise<RequestHistoryEntry[]> {
  const response = await fetch(
    `${API_URL}/loans/equipment/${equipmentId}/history/`,
    {
      cache: "no-store",
      headers: { Authorization: `Token ${localStorage.getItem("token")}` },
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(errorMessage(data, "Unable to load item history."));
  }

  return data as RequestHistoryEntry[];
}
