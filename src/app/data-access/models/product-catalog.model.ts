/** Catálogo de categorías (máx. 2 niveles) y marcas por negocio. */

export interface ProductCategory {
  id: string;
  businessId: string;
  name: string;
  code?: string | null;
  description?: string | null;
  parentId?: string | null;
  isActive: boolean;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
  children?: ProductCategory[];
}

export interface ProductBrand {
  id: string;
  businessId: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductCategoryPayload {
  name: string;
  code?: string;
  description?: string;
  parentId?: string | null;
}

export interface UpdateProductCategoryPayload {
  name?: string;
  code?: string | null;
  description?: string | null;
}

export interface CreateProductBrandPayload {
  name: string;
  description?: string;
}

export interface UpdateProductBrandPayload {
  name?: string;
  description?: string | null;
}
