import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Product {
  id: string; sku: string; name: string; unit: string;
  purchasePrice: string | number; sellingPrice: string | number;
  balances?: Array<{ quantity: string | number; siteId: string }>;
}
export interface CashSession {
  id: string; status: string; openingAmount: string | number; openedAt: string;
  expectedAmount?: string | number; varianceAmount?: string | number;
}
export interface StockMovement { id: string; type: string; quantity: string | number; reason?: string | null; reference?: string | null; occurredAt: string; product?: { name: string }; }
export interface Sale {
  id: string; receiptNumber: string; total: string | number; createdAt: string;
  items: Array<{ productName: string; quantity: string | number; lineTotal: string | number }>;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';
  private get headers() {
    const organizationId = localStorage.getItem('umoja.organizationId') ?? '';
    return new HttpHeaders({ 'x-organization-id': organizationId });
  }
  products(siteId: string): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.baseUrl}/products?siteId=${encodeURIComponent(siteId)}`, { headers: this.headers });
  }
  movements(siteId: string): Observable<StockMovement[]> {
    return this.http.get<StockMovement[]>(`${this.baseUrl}/stock/movements?siteId=${encodeURIComponent(siteId)}`, { headers: this.headers });
  }
  sessions(siteId: string): Observable<CashSession[]> {
    return this.http.get<CashSession[]>(`${this.baseUrl}/cash/sessions?siteId=${encodeURIComponent(siteId)}`, { headers: this.headers });
  }
  sales(siteId: string): Observable<Sale[]> {
    return this.http.get<Sale[]>(`${this.baseUrl}/sales?siteId=${encodeURIComponent(siteId)}`, { headers: this.headers });
  }
  openCash(body: { siteId: string; openingAmount: number; openedById: string }) {
    return this.http.post<CashSession>(`${this.baseUrl}/cash/open`, body, { headers: this.headers });
  }
  createProduct(body: Record<string, unknown>) {
    return this.http.post<Product>(`${this.baseUrl}/products`, body, { headers: this.headers });
  }
  createSale(body: Record<string, unknown>) {
    return this.http.post<Sale>(`${this.baseUrl}/sales`, body, { headers: this.headers });
  }
  adjustStock(body: Record<string, unknown>) {
    return this.http.post(`${this.baseUrl}/stock/adjustments`, body, { headers: this.headers });
  }
  closeCash(body: { sessionId: string; closedById: string; countedAmount: number }) {
    return this.http.post<CashSession>(`${this.baseUrl}/cash/close`, body, { headers: this.headers });
  }
}
