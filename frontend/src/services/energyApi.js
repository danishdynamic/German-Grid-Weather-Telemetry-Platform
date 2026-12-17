const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

export async function fetchDashboardData(limit = 96) {
  const response = await fetch(`${API_BASE_URL}/dashboard?limit=${limit}`);
  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}
