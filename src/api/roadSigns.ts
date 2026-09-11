import { api } from "./axios";

export interface RoadSignDto {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  imageUrl: string | null;
}

export interface RoadSignCategoryDto {
  id: string;
  orderIndex: number;
  name: string;
  signs: RoadSignDto[];
}

// ── Admin DTOs ──
export interface AdminCategoryTranslation { language: string; name: string; }
export interface AdminSignTranslation { language: string; name: string; description: string | null; }

export interface AdminRoadSignDto {
  id: string;
  categoryId: string;
  code: string | null;
  orderIndex: number;
  isActive: boolean;
  imageUrl: string | null;
  translations: AdminSignTranslation[];
}

export interface AdminRoadSignCategoryDto {
  id: string;
  orderIndex: number;
  translations: AdminCategoryTranslation[];
  signs: AdminRoadSignDto[];
}

export const roadSignsApi = {
  // public
  list: () => api.get<RoadSignCategoryDto[]>("/road-signs").then((r) => r.data),

  // admin
  adminList: () => api.get<AdminRoadSignCategoryDto[]>("/admin/road-signs").then((r) => r.data),

  createCategory: (orderIndex: number, translations: AdminCategoryTranslation[]) =>
    api.post<{ id: string }>("/admin/road-signs/categories", { orderIndex, translations }).then((r) => r.data),
  updateCategory: (id: string, orderIndex: number, translations: AdminCategoryTranslation[]) =>
    api.put(`/admin/road-signs/categories/${id}`, { orderIndex, translations }),
  deleteCategory: (id: string) => api.delete(`/admin/road-signs/categories/${id}`),

  createSign: (categoryId: string, code: string | null, orderIndex: number, translations: AdminSignTranslation[]) =>
    api.post<{ id: string }>("/admin/road-signs", { categoryId, code, orderIndex, translations }).then((r) => r.data),
  updateSign: (id: string, categoryId: string, code: string | null, orderIndex: number, isActive: boolean, translations: AdminSignTranslation[]) =>
    api.put(`/admin/road-signs/${id}`, { categoryId, code, orderIndex, isActive, translations }),
  deleteSign: (id: string) => api.delete(`/admin/road-signs/${id}`),

  uploadImage: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post<{ imageKey: string; imageUrl: string }>(`/admin/road-signs/${id}/image`, form).then((r) => r.data);
  },
  deleteImage: (id: string) => api.delete(`/admin/road-signs/${id}/image`),
};
