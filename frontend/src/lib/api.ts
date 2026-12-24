
const API_URL = process.env.NEXT_PUBLIC_API_URL;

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
    headers: {
      "Content-Type": "application/json",
    },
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
      note: note,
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
    body: JSON.stringify({
      due_at: dueAt,
    }),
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
    throw new Error(
      data.error || data.message || data.detail || "Failed to create equipment"
    );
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
    throw new Error(
      data.error || data.message || data.detail || "Failed to update equipment"
    );
  }

  return data;
}
