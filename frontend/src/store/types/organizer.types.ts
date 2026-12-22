import { PaginationParams } from "./api.types";

export type ApplicationStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface OrganizerApplication {
  id: number;
  organizerId: number;
  userId?: number | string;
  userName?: string;
  userEmail?: string;
  organizationName: string;
  description: string;
  mobileNumber: string;
  websiteUrl: string | null;
  website?: string | null;
  reviewedById: number | null;
  rejectionReason: string | null;
  status: ApplicationStatus;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminApplicationsQueryParams extends PaginationParams {
  status?: ApplicationStatus;
}

export interface OrganizerApplicationFormValues {
  organizationName: string;
  description: string;
  mobileNumber: string;
  websiteUrl: string;
}

export interface OrganizerApplicationRequest {
  organizationName: string;
  description: string;
  mobileNumber: string;
  websiteUrl?: string;
}

export interface RejectOrganizerApplicationRequest {
  id: number | string;
  rejectionReason: string;
}
