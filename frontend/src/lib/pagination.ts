import { PageResponse, PaginationParams } from "@/store/types/api.types";

export const DEFAULT_PAGE_SIZE = 10;

export function createEmptyPage<T>(
  size: number = DEFAULT_PAGE_SIZE,
): PageResponse<T> {
  return {
    content: [],
    page: 0,
    size,
    totalElements: 0,
    totalPages: 0,
    last: true,
  };
}

export function extractPageContent<T>(
  data?: PageResponse<T> | T[] | null,
): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return Array.isArray(data.content) ? data.content : [];
}

export function normalizePageResponse<T>(
  data?: Partial<PageResponse<T>> | T[] | null,
  fallbackSize: number = DEFAULT_PAGE_SIZE,
): PageResponse<T> {
  if (!data) {
    return createEmptyPage<T>(fallbackSize);
  }

  if (Array.isArray(data)) {
    return {
      content: data,
      page: 0,
      size: data.length || fallbackSize,
      totalElements: data.length,
      totalPages: data.length > 0 ? 1 : 0,
      last: true,
    };
  }

  const content = Array.isArray(data.content) ? data.content : [];
  const page = typeof data.page === "number" ? data.page : 0;
  const size = typeof data.size === "number" ? data.size : fallbackSize;
  const totalElements =
    typeof data.totalElements === "number"
      ? data.totalElements
      : content.length;
  const totalPages =
    typeof data.totalPages === "number"
      ? data.totalPages
      : size > 0
        ? Math.ceil(totalElements / size)
        : 0;
  const last =
    typeof data.last === "boolean"
      ? data.last
      : totalPages === 0 || page >= totalPages - 1;

  return {
    content,
    page,
    size,
    totalElements,
    totalPages,
    last,
  };
}

export function getPageRange(
  pageData: Pick<
    PageResponse<unknown>,
    "page" | "size" | "totalElements" | "content"
  >,
): { start: number; end: number; total: number } {
  const total = pageData.totalElements;
  if (total === 0 || pageData.content.length === 0) {
    return { start: 0, end: 0, total: 0 };
  }

  const start = pageData.page * pageData.size + 1;
  const end = Math.min(start + pageData.content.length - 1, total);
  return { start, end, total };
}

export function hasPreviousPage(
  pageData: Pick<PageResponse<unknown>, "page">,
): boolean {
  return pageData.page > 0;
}

export function hasNextPage(
  pageData: Pick<PageResponse<unknown>, "page" | "totalPages" | "last">,
): boolean {
  return !pageData.last && pageData.page < pageData.totalPages - 1;
}

export function getVisiblePages(
  currentPage: number,
  totalPages: number,
  maxVisible: number = 5,
): number[] {
  if (totalPages <= 0) return [];
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, idx) => idx);
  }

  const half = Math.floor(maxVisible / 2);
  let start = Math.max(0, currentPage - half);
  const end = Math.min(totalPages - 1, start + maxVisible - 1);

  if (end - start + 1 < maxVisible) {
    start = Math.max(0, end - maxVisible + 1);
  }

  return Array.from({ length: end - start + 1 }, (_, idx) => start + idx);
}

export function buildPaginationParams<
  T extends PaginationParams &
    Record<string, string | number | boolean | undefined | null>,
>(params?: T): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {
    page: params?.page ?? 0,
    size: params?.size ?? DEFAULT_PAGE_SIZE,
  };

  if (!params) return query;

  for (const [key, value] of Object.entries(params)) {
    if (key === "page" || key === "size") continue;
    if (value !== undefined && value !== null && value !== "") {
      query[key] = value;
    }
  }

  return query;
}
