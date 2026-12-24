// Assisted-by: Antigravity:gemini-4-argon (2026-12-24)
import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ParsedProduct } from './interfaces/parsed-product.interface.js';

interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: { text?: string }[];
    };
  }[];
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string | undefined;
  private readonly model: string;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.apiKey = this.config.get<string>('GEMINI_API_KEY');
    this.model = this.config.get<string>('GEMINI_MODEL') || 'gemini-2.5-flash';
  }

  async parseProduct(text: string): Promise<ParsedProduct> {
    if (!this.apiKey) {
      throw new BadGatewayException('GEMINI_API_KEY belum diset di server');
    }

    const categories = await this.prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    const categoryList =
      categories.length > 0
        ? categories.map((c) => `- "${c.name}" (id: "${c.id}")`).join('\n')
        : '(belum ada kategori)';

    const systemPrompt = `Kamu adalah asisten yang mengubah kalimat bebas berbahasa Indonesia menjadi data produk inventaris toko yang terstruktur.
Daftar kategori yang tersedia di database:
${categoryList}

Balas HANYA dengan JSON valid, tanpa markdown atau teks lain, dengan bentuk persis:
{"name": string, "sku": string, "description": string, "price": number, "stock": number, "minStock": number, "categoryId": string}

Aturan:
- price, stock, minStock harus bilangan bulat >= 0 (default minStock = 5 jika tidak disebut, stock = 0 jika tidak disebut, price = 0 jika tidak disebut).
- Jika SKU tidak disebut, buat SKU singkat huruf besar berdasarkan nama produk (mis. "TB-001").
- Jika kategori cocok dengan daftar di atas, isi categoryId dengan id-nya; jika tidak cocok, isi "".
- Jika deskripsi tidak disebut, isi "".`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [{ role: 'user', parts: [{ text }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0,
          },
        }),
      });
    } catch (err) {
      this.logger.error(
        'Gagal menghubungi Gemini API',
        err instanceof Error ? err.stack : err,
      );
      throw new BadGatewayException('Gagal menghubungi layanan AI');
    }

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      this.logger.error(
        `Gemini API merespons status ${response.status}: ${errorBody.slice(0, 300)}`,
      );
      throw new BadGatewayException(
        'Layanan AI sedang bermasalah, coba lagi nanti',
      );
    }

    const body = (await response.json()) as GeminiResponse;
    const rawContent = body.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawContent) {
      throw new BadGatewayException('Layanan AI tidak mengembalikan hasil');
    }

    const validCategoryIds = new Set(categories.map((c) => c.id));
    return this.normalize(rawContent, text, validCategoryIds);
  }

  private normalize(
    rawContent: string,
    fallbackText: string,
    validCategoryIds: Set<string>,
  ): ParsedProduct {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawContent) as Record<string, unknown>;
    } catch {
      this.logger.warn(`Gemini membalas JSON tidak valid: ${rawContent}`);
      throw new BadGatewayException(
        'Layanan AI membalas format yang tidak terduga',
      );
    }

    const name =
      typeof parsed.name === 'string' && parsed.name.trim().length > 0
        ? parsed.name.trim().slice(0, 120)
        : fallbackText.trim().slice(0, 120);

    const sku =
      typeof parsed.sku === 'string' && parsed.sku.trim().length > 0
        ? parsed.sku.trim().toUpperCase().slice(0, 40)
        : '';

    const description =
      typeof parsed.description === 'string'
        ? parsed.description.trim().slice(0, 500)
        : '';

    const toNonNegInt = (val: unknown, fallback: number) => {
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
    };

    const price = toNonNegInt(parsed.price, 0);
    const stock = toNonNegInt(parsed.stock, 0);
    const minStock = toNonNegInt(parsed.minStock, 5);

    const categoryId =
      typeof parsed.categoryId === 'string' &&
      validCategoryIds.has(parsed.categoryId)
        ? parsed.categoryId
        : '';

    return { name, sku, description, price, stock, minStock, categoryId };
  }
}
