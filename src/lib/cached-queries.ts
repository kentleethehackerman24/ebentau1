import { unstable_cache } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

/**
 * unstable_cache stores results as JSON, which turns Date objects into ISO
 * strings. Revive them so server components can keep calling Date methods.
 */
function reviveDates<T>(value: T): T {
  if (typeof value === 'string' && ISO_DATE.test(value)) {
    return new Date(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => reviveDates(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = reviveDates(item);
    }
    return out as T;
  }
  return value;
}

function cached<TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  keyParts: string[],
  options: { revalidate: number; tags?: string[] }
): (...args: TArgs) => Promise<TResult> {
  const cachedFn = unstable_cache(fn, keyParts, options);
  return async (...args: TArgs) => reviveDates(await cachedFn(...args));
}

export const getCachedCategories = cached(
  async (type: 'MARKETPLACE' | 'NEED') =>
    prisma.category.findMany({
      where: { type },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    }),
  ['categories'],
  { revalidate: 300, tags: ['categories'] }
);

export type MarketplaceQuery = {
  category: string;
  q: string;
  sort: string;
  condition: string;
  minPrice: number | null;
  maxPrice: number | null;
  page: number;
  limit: number;
};

async function fetchMarketplaceData(filters: MarketplaceQuery) {
  const where: Prisma.ListingWhereInput = { status: 'ACTIVE', type: 'PRODUCT' };

  if (filters.category !== 'All') {
    where.category = { name: filters.category };
  }
  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q, mode: 'insensitive' } },
      { description: { contains: filters.q, mode: 'insensitive' } },
    ];
  }
  if (filters.condition !== 'All') {
    where.condition = filters.condition as Prisma.ListingWhereInput['condition'];
  }
  if (filters.minPrice !== null || filters.maxPrice !== null) {
    where.priceCentavos = {};
    if (filters.minPrice !== null) where.priceCentavos.gte = filters.minPrice;
    if (filters.maxPrice !== null) where.priceCentavos.lte = filters.maxPrice;
  }

  let orderBy: Prisma.ListingOrderByWithRelationInput = { createdAt: 'desc' };
  switch (filters.sort) {
    case 'price_asc':
      orderBy = { priceCentavos: 'asc' };
      break;
    case 'price_desc':
      orderBy = { priceCentavos: 'desc' };
      break;
    case 'popular':
      orderBy = { views: 'desc' };
      break;
    case 'ending_soon':
      orderBy = { createdAt: 'asc' };
      break;
  }

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        seller: {
          select: {
            id: true,
            fullName: true,
            courseOrDept: true,
            trustScore: true,
            avatarUrl: true,
          },
        },
        category: { select: { id: true, name: true, slug: true } },
        business: { select: { id: true, name: true, slug: true } },
        media: { select: { url: true, kind: true }, orderBy: { order: 'asc' }, take: 1 },
        _count: { select: { favorites: true } },
      },
      orderBy,
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit,
    }),
    prisma.listing.count({ where }),
  ]);

  return { listings, total };
}

export const getMarketplaceData = cached(fetchMarketplaceData, ['marketplace-data'], {
  revalidate: 15,
  tags: ['listings'],
});

export const getCachedHomeListings = cached(
  async () =>
    prisma.listing.findMany({
      where: { status: 'ACTIVE', type: 'PRODUCT' },
      include: {
        seller: { select: { fullName: true, courseOrDept: true, trustScore: true } },
        category: { select: { name: true } },
        media: { select: { url: true, kind: true }, orderBy: { order: 'asc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ['home-listings'],
  { revalidate: 15, tags: ['listings'] }
);

export const getCachedHomeNeeds = cached(
  async () =>
    prisma.needThread.findMany({
      where: { status: 'OPEN' },
      include: {
        author: { select: { fullName: true, courseOrDept: true, trustScore: true } },
        category: { select: { name: true } },
        comments: { select: { id: true } },
        media: { select: { url: true }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
  ['home-needs'],
  { revalidate: 15, tags: ['needs'] }
);

export const getCachedApprovedTutors = cached(
  async (take: number) =>
    prisma.tutorProfile.findMany({
      where: { status: 'APPROVED' },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            courseOrDept: true,
            trustScore: true,
            avatarUrl: true,
          },
        },
        availability: true,
      },
      take,
    }),
  ['approved-tutors'],
  { revalidate: 30, tags: ['tutors'] }
);

export const getCachedHomePromotions = cached(
  async () => {
    const now = new Date();
    return prisma.promotion.findMany({
      where: {
        status: 'ACTIVE',
        startsAt: { lte: now },
        endsAt: { gte: now },
      },
      include: {
        owner: { select: { fullName: true, trustScore: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });
  },
  ['home-promotions'],
  { revalidate: 20, tags: ['promotions'] }
);

export type EventsQuery = {
  type: string;
  page: number;
  limit: number;
};

export const getCachedEventsPage = cached(
  async (query: EventsQuery) => {
    const where: Prisma.EventWhereInput = {
      status: 'APPROVED',
      endsAt: { gte: new Date() },
    };
    if (query.type !== 'All') {
      where.type = query.type as Prisma.EventWhereInput['type'];
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: {
          organizer: {
            select: {
              id: true,
              fullName: true,
              courseOrDept: true,
              trustScore: true,
              avatarUrl: true,
            },
          },
          business: { select: { name: true, slug: true, logo: true } },
          spot: { select: { name: true } },
          _count: { select: { rsvps: true } },
        },
        orderBy: { startsAt: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { events, total };
  },
  ['events-page'],
  { revalidate: 15, tags: ['events'] }
);

export type PromotionsQuery = {
  type: string;
  page: number;
  limit: number;
};

export const getCachedPromotionsPage = cached(
  async (query: PromotionsQuery) => {
    const where: Prisma.PromotionWhereInput = { status: 'ACTIVE' };
    if (query.type !== 'All') {
      where.type = query.type as Prisma.PromotionWhereInput['type'];
    }

    const [promotions, total] = await Promise.all([
      prisma.promotion.findMany({
        where,
        include: {
          owner: {
            select: {
              fullName: true,
              courseOrDept: true,
              trustScore: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.promotion.count({ where }),
    ]);

    const targetBusinessIds = Array.from(
      new Set(
        promotions
          .filter((promo) => promo.targetType === 'BUSINESS' && promo.targetId)
          .map((promo) => promo.targetId as string)
      )
    );
    const targetBusinesses = targetBusinessIds.length
      ? await prisma.business.findMany({
          where: { id: { in: targetBusinessIds } },
          select: { id: true, name: true, trustScore: true },
        })
      : [];

    return { promotions, total, targetBusinesses };
  },
  ['promotions-page'],
  { revalidate: 15, tags: ['promotions'] }
);

export type NeedsQuery = {
  category: string;
  q: string;
  page: number;
  limit: number;
};

export const getCachedNeedsPage = cached(
  async (query: NeedsQuery) => {
    const where: Prisma.NeedThreadWhereInput = { status: 'OPEN' };
    if (query.category !== 'All') {
      where.category = { name: query.category };
    }
    if (query.q) {
      where.OR = [
        { title: { contains: query.q, mode: 'insensitive' } },
        { body: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const [threads, total] = await Promise.all([
      prisma.needThread.findMany({
        where,
        include: {
          author: {
            select: {
              id: true,
              fullName: true,
              courseOrDept: true,
              trustScore: true,
              avatarUrl: true,
            },
          },
          category: { select: { name: true } },
          comments: { select: { id: true, isProposal: true } },
          _count: { select: { comments: true } },
          media: { select: { url: true, kind: true }, orderBy: { order: 'asc' }, take: 1 },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.needThread.count({ where }),
    ]);

    return { threads, total };
  },
  ['needs-page'],
  { revalidate: 10, tags: ['needs'] }
);

export const getCachedBusinesses = cached(
  async () =>
    prisma.business.findMany({
      include: {
        owner: { select: { id: true, fullName: true, courseOrDept: true, trustScore: true } },
        _count: { select: { listings: true, supporters: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ['businesses-list'],
  { revalidate: 30, tags: ['businesses'] }
);

export const getCachedSafeMap = cached(
  async () => {
    const [spots, hazards] = await Promise.all([
      prisma.safeSpot.findMany({ where: { active: true }, orderBy: { name: 'asc' } }),
      prisma.hazardSpot.findMany({ where: { active: true }, orderBy: { name: 'asc' } }),
    ]);
    return { spots, hazards };
  },
  ['safe-map'],
  { revalidate: 30, tags: ['safe-spots', 'hazards'] }
);
