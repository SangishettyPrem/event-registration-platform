export function getApiErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

export function getApiErrorCode(error) {
  return (
    error?.response?.data?.code ||
    error?.response?.data?.errorCode ||
    null
  );
}

export function normalizePageResponse(data) {
  if (!data || Array.isArray(data)) {
    const items = Array.isArray(data) ? data : [];
    return {
      content: items,
      page: 0,
      size: items.length || 10,
      totalElements: items.length,
      totalPages: items.length > 0 ? 1 : 0,
      first: true,
      last: true,
    };
  }

  const content = Array.isArray(data.content) ? data.content : [];
  const page = data.page ?? data.number ?? 0;
  const size = data.size ?? 10;
  const totalElements = data.totalElements ?? content.length;
  const totalPages =
    data.totalPages ?? (size > 0 ? Math.ceil(totalElements / size) : 1);

  return {
    content,
    page,
    size,
    totalElements,
    totalPages,
    first: data.first ?? page <= 0,
    last: data.last ?? (totalPages === 0 || page >= totalPages - 1),
  };
}

export function formatDateTime(isoString) {
  if (!isoString) return "TBA";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatPrice(amount, currency = "INR") {
  const numeric = Number(amount ?? 0);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return "Free";
  }
  if (currency === "INR") {
    return `₹${numeric.toLocaleString("en-IN")}`;
  }
  return `${currency} ${numeric.toLocaleString()}`;
}
