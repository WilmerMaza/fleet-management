import { Observable } from 'rxjs';
import {
  CreateProductBrandPayload,
  CreateProductCategoryPayload,
  ProductBrand,
  ProductCategory,
  UpdateProductBrandPayload,
  UpdateProductCategoryPayload,
} from '../models/product-catalog.model';

export abstract class ProductCatalogRepository {
  abstract listCategories(
    businessId: string,
    query?: { search?: string; activeOnly?: boolean; tree?: boolean },
  ): Observable<ProductCategory[]>;
  abstract getCategory(businessId: string, id: string): Observable<ProductCategory>;
  abstract createCategory(
    businessId: string,
    payload: CreateProductCategoryPayload,
  ): Observable<ProductCategory>;
  abstract updateCategory(
    businessId: string,
    id: string,
    payload: UpdateProductCategoryPayload,
  ): Observable<ProductCategory>;
  abstract setCategoryActive(
    businessId: string,
    id: string,
    isActive: boolean,
  ): Observable<ProductCategory>;

  abstract listBrands(
    businessId: string,
    query?: { search?: string; activeOnly?: boolean },
  ): Observable<ProductBrand[]>;
  abstract getBrand(businessId: string, id: string): Observable<ProductBrand>;
  abstract createBrand(
    businessId: string,
    payload: CreateProductBrandPayload,
  ): Observable<ProductBrand>;
  abstract updateBrand(
    businessId: string,
    id: string,
    payload: UpdateProductBrandPayload,
  ): Observable<ProductBrand>;
  abstract setBrandActive(
    businessId: string,
    id: string,
    isActive: boolean,
  ): Observable<ProductBrand>;
}
