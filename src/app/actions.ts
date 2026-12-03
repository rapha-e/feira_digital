"use server";

import {
  recordWhatsAppClick,
  recordStoreView,
  getAllBusinessesAdmin,
  updateBusinessAdmin,
  deleteBusinessAdmin,
  createCategoryAdmin,
  updateCategoryAdmin,
  deleteCategoryAdmin,
  updateProductAdmin,
  deleteProductAdmin,
  getCategories,
} from "@/lib/data";
import { getAuthenticatedAdmin, requireAdmin } from "@/lib/auth/admin";
import { Business, Category, Product } from "@/types";

export async function trackWhatsAppClick(businessId: string) {
  if (!businessId) return;
  await recordWhatsAppClick(businessId);
}

export async function trackStoreView(businessId: string) {
  if (!businessId) return;
  await recordStoreView(businessId);
}

// Verificação de sessão administrativa no servidor
export async function adminCheckSession() {
  const admin = await getAuthenticatedAdmin();
  return {
    isAdmin: Boolean(admin),
    email: admin?.email || null,
  };
}

// Actions Administrativas (todas protegidas no servidor via requireAdmin)
export async function adminLoadData() {
  await requireAdmin();
  const [businesses, categories] = await Promise.all([
    getAllBusinessesAdmin(),
    getCategories(),
  ]);
  return { businesses, categories };
}

export async function adminUpdateBusiness(id: string, updates: Partial<Business>) {
  await requireAdmin();
  return await updateBusinessAdmin(id, updates);
}

export async function adminDeleteBusiness(id: string) {
  await requireAdmin();
  return await deleteBusinessAdmin(id);
}

export async function adminCreateCategory(name: string, slug: string, icon?: string) {
  await requireAdmin();
  return await createCategoryAdmin({ name, slug, icon });
}

export async function adminUpdateCategory(id: string, updates: Partial<Category>) {
  await requireAdmin();
  return await updateCategoryAdmin(id, updates);
}

export async function adminDeleteCategory(id: string) {
  await requireAdmin();
  return await deleteCategoryAdmin(id);
}

export async function adminUpdateProduct(id: string, updates: Partial<Product>) {
  await requireAdmin();
  return await updateProductAdmin(id, updates);
}

export async function adminDeleteProduct(id: string) {
  await requireAdmin();
  return await deleteProductAdmin(id);
}
