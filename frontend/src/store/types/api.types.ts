export interface BackendError {
  message: string;
  errorCode: string;
  timestamp: string;
}

export interface BackendSuccess {
  message: string;
  success: boolean;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface PaginationParams {
  page?: number;
  size?: number;
}
