import { describe, expect, it } from 'vitest';
import {
  SAMPLE_MENU_IMPORT_JSON,
  buildMenuExportPayload,
  parseMenuImportJson,
} from '@/lib/menuImport';
import type { Category, Menu, MenuItem } from '@/types';

describe('menuImport helpers', () => {
  it('parses the bundled sample JSON cleanly', () => {
    const res = parseMenuImportJson(SAMPLE_MENU_IMPORT_JSON);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.name).toBe('All-Day Menu');
    expect(res.data.totalCategories).toBe(2);
    expect(res.data.totalItems).toBe(3);
    expect(res.data.categories[1].items[0].variants).toHaveLength(2);
  });

  it('strips markdown fences, supports dishes alias, normalizes foodType/labels, and merges duplicate categories', () => {
    const aiText = `\`\`\`json
    [
      {
        "name": "Starters",
        "dishes": [
          {
            "name": "Chicken Lollipop",
            "price": "260",
            "foodType": "Non-Veg",
            "labels": ["Best Seller", "spicy"],
            "portion": "6 pcs",
            "imageUrl": "data:image/webp;base64,abc123"
          }
        ]
      },
      {
        "name": "starters",
        "items": [
          {
            "name": "Gobi Manchurian",
            "price": 180
          }
        ]
      }
    ]
    \`\`\``;

    const res = parseMenuImportJson(aiText);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.totalCategories).toBe(1);
    expect(res.data.totalItems).toBe(2);
    expect(res.data.warnings.length).toBeGreaterThan(0);

    const [first, second] = res.data.categories[0].items;
    expect(first.price).toBe(260);
    expect(first.foodType).toBe('non_veg');
    expect(first.labels).toEqual(['bestseller', 'spicy']);
    expect(first.portionDetails).toBe('6 pcs');
    expect(first.imageUrl).toBeUndefined();

    expect(second.foodType).toBe('veg');
    expect(second.isAvailable).toBe(true);
    expect(second.description).toBe('');
  });

  it('returns clear validation errors for invalid JSON or negative prices', () => {
    const badSyntax = parseMenuImportJson('{ broken json');
    expect(badSyntax.ok).toBe(false);
    if (!badSyntax.ok) {
      expect(badSyntax.errors[0]).toContain('Invalid JSON syntax');
    }

    const negativePrice = parseMenuImportJson(
      JSON.stringify({
        categories: [
          {
            name: 'Mains',
            items: [{ name: 'Biryani', price: -50 }],
          },
        ],
      })
    );
    expect(negativePrice.ok).toBe(false);
    if (!negativePrice.ok) {
      expect(negativePrice.errors.some((e) => e.includes('price'))).toBe(true);
    }
  });

  it('exports a menu payload that round-trips back through parseMenuImportJson', () => {
    const menu: Menu = {
      id: 'm1',
      restaurantId: 'r1',
      restaurantSlug: 'demo',
      name: 'Lunch Menu',
      slug: 'lunch-menu',
      description: 'Daily specials',
      language: 'en',
      theme: 'cafe',
      isPublished: true,
      isActive: true,
      scheduleEnabled: false,
      schedule: null,
      createdAt: 1,
      updatedAt: 1,
    };
    const categories: Category[] = [
      {
        id: 'c1',
        menuId: 'm1',
        restaurantId: 'r1',
        name: 'Mains',
        description: 'Hearty meals',
        sortOrder: 0,
        isVisible: true,
        createdAt: 1,
        updatedAt: 1,
      },
    ];
    const items: MenuItem[] = [
      {
        id: 'i1',
        menuId: 'm1',
        restaurantId: 'r1',
        categoryId: 'c1',
        name: 'Masala Dosa',
        description: 'Crispy crepe with potato filling',
        price: 110,
        imageUrl: 'data:image/webp;base64,inlineblob',
        foodType: 'veg',
        isAvailable: true,
        isSpecial: true,
        labels: ['bestseller'],
        allergens: [],
        sortOrder: 0,
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: 'i2',
        menuId: 'm1',
        restaurantId: 'r1',
        categoryId: 'c1',
        name: 'Cold Coffee',
        description: 'Chilled espresso milk',
        price: 95,
        imageUrl: 'https://cdn.example.com/coffee.jpg',
        foodType: 'veg',
        isAvailable: true,
        labels: [],
        allergens: ['Dairy'],
        sortOrder: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    ];

    const exported = buildMenuExportPayload(menu, categories, items);
    expect(exported.categories[0].items[0]).not.toHaveProperty('imageUrl');
    expect(exported.categories[0].items[1].imageUrl).toBe('https://cdn.example.com/coffee.jpg');

    const roundTrip = parseMenuImportJson(JSON.stringify(exported));
    expect(roundTrip.ok).toBe(true);
    if (!roundTrip.ok) return;
    expect(roundTrip.data.totalCategories).toBe(1);
    expect(roundTrip.data.totalItems).toBe(2);
    expect(roundTrip.data.theme).toBe('cafe');
  });
});
