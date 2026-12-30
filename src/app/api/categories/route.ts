import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePlatform } from '@/lib/cached';
import { z } from 'zod';

// Depends on the session/request, so never let Next evaluate this route at
// build time (doing so logs "Dynamic server usage" and can cache a stale body).
export const dynamic = 'force-dynamic';

const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  slug: z.string().trim().max(60).optional().or(z.literal('')),
  type: z.enum(['MARKETPLACE', 'NEED', 'SERVICE']),
});

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    const where = type ? { type } : {};

    const categories = await prisma.category.findMany({
      where,
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, type: true },
    });

    return NextResponse.json({ categories });
  } catch (error) {
    console.error('Categories GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const name = parsed.data.name.replace(/\s+/g, ' ');
    const slug = slugify(parsed.data.slug || name);
    if (!slug) {
      return NextResponse.json(
        { error: 'Please enter a valid category name or slug.' },
        { status: 400 }
      );
    }

    const duplicate = await prisma.category.findFirst({
      where: {
        OR: [
          { name: { equals: name, mode: 'insensitive' } },
          { slug: { equals: slug, mode: 'insensitive' } },
        ],
      },
      select: { name: true, slug: true },
    });
    if (duplicate) {
      const isSlugClash = duplicate.slug.toLowerCase() === slug;
      return NextResponse.json(
        {
          error: isSlugClash
            ? `The slug "${slug}" is already used by "${duplicate.name}". Try a different name or slug.`
            : `A category named "${duplicate.name}" already exists.`,
        },
        { status: 409 }
      );
    }

    const category = await prisma.category.create({
      data: { name, slug, type: parsed.data.type },
    });
    revalidatePlatform('categories');

    await prisma.auditLog.create({
      data: {
        actorId: (session.user as any).id,
        action: 'CATEGORY_CREATED',
        entityType: 'Category',
        entityId: category.id,
        metaJson: { name: category.name, slug: category.slug, type: category.type },
      },
    });

    return NextResponse.json({ message: 'Category added.', category }, { status: 201 });
  } catch (error: any) {
    console.error('Categories POST error:', error);
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { error: 'A category with that name or slug already exists.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Failed to add category' }, { status: 500 });
  }
}