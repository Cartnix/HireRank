import { apiFetch } from "@/shared/api/client";
import { listVacancyViews, vacancyDetail, vacancyView, type VacancyDTO, type VacancyInput, type VacancyUpdate } from "@/shared/api/ats";
import type { Job } from "./types";
export type VacancyStatus = "draft" | "open" | "closed";
export interface CreateVacancyPayload {
  title: string; department: string; description: string; requirements: string[]; status?: VacancyStatus;
  location?: string; employmentType?: "full-time" | "part-time" | "internship";
  salaryMin?: number | null; salaryMax?: number | null; recruiter?: string; experience?: string;
}
export function toVacancyBody(payload: CreateVacancyPayload): VacancyInput {
  return {
    title: payload.title,
    department: payload.department,
    description: payload.description,
    requirements: payload.requirements,
    status: payload.status ?? "draft",
    location: payload.location ?? null,
    employment_type: payload.employmentType ?? null,
    salary_min: payload.salaryMin ?? null,
    salary_max: payload.salaryMax ?? null,
    experience: payload.experience ?? null,
    recruiter: payload.recruiter ?? null,
  };
}
export async function createVacancy(payload: CreateVacancyPayload): Promise<Job> {
  return vacancyView(await apiFetch<VacancyDTO>("/vacancies/", { method: "POST", json: toVacancyBody(payload) }));
}
export const getVacancies = listVacancyViews;
export const getVacancy = vacancyDetail;
export async function updateVacancy(id: string, payload: VacancyUpdate): Promise<Job> {
  return vacancyView(await apiFetch<VacancyDTO>(`/vacancies/${id}`, { method: "PATCH", json: payload }));
}
export async function deleteVacancy(id: string): Promise<void> { await apiFetch<void>(`/vacancies/${id}`, { method: "DELETE" }); }
