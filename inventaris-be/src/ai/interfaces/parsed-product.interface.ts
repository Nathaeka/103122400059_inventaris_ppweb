// Assisted-by: Antigravity:gemini-4-argon (2026-12-24)
export interface ParsedProduct {
  name: string;
  sku: string;
  description: string;
  price: number;
  stock: number;
  minStock: number;
  categoryId: string;
}
