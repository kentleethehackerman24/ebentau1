import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { DEFAULT_SAFE_SPOTS, SAFE_SPOT_PINS } from '@/lib/safe-spots';

export const dynamic = 'force-dynamic';

type SpotResponse = {
  id: string;
  name: string;
  note: string;
  lat: number;
  lng: number;
  hours: string | null;
  photoUrl: string | null;
};

function canonicalSpots(): SpotResponse[] {
  return DEFAULT_SAFE_SPOTS.map((spot, index) => ({
    id: `default-${index + 1}`,
    name: spot.name,
    note: spot.note,
    lat: spot.lat,
    lng: spot.lng,
    hours: spot.hours ?? null,
    photoUrl: null,
  }));
}

/**
 * If the SafeSpot table is missing (fresh/empty database), create it and seed
 * the canonical campus spots so the Safe Map and meetup flows work right away.
 */
async function ensureSafeSpotTable(): Promise<boolean> {
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "SafeSpot" (
        "id" TEXT NOT NULL,
        "name" TEXT NOT NULL,
        "note" TEXT NOT NULL,
        "lat" DOUBLE PRECISION NOT NULL,
        "lng" DOUBLE PRECISION NOT NULL,
        "photoUrl" TEXT,
        "hours" TEXT,
        "pinX" DOUBLE PRECISION,
        "pinY" DOUBLE PRECISION,
        "active" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY ("id")
      )
    `);

    for (const spot of DEFAULT_SAFE_SPOTS) {
      const pin = SAFE_SPOT_PINS[spot.name];
      await prisma.$executeRawUnsafe(
        `INSERT INTO "SafeSpot"
          ("id", "name", "note", "lat", "lng", "photoUrl", "hours", "pinX", "pinY", "active", "createdAt")
         SELECT $1, $2, $3, $4, $5, NULL, $6, $7, $8, true, NOW()
         WHERE NOT EXISTS (SELECT 1 FROM "SafeSpot" WHERE "name" = $2)`,
        `seed-${crypto.randomBytes(8).toString('hex')}`,
        spot.name,
        spot.note,
        spot.lat,
        spot.lng,
        spot.hours,
        pin?.x ?? null,
        pin?.y ?? null
      );
    }
    return true;
  } catch (error) {
    console.error('Safe spots: could not self-heal table:', error);
    return false;
  }
}

export async function GET(request: NextRequest) {
  try {
    const spots = await prisma.safeSpot.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, note: true, lat: true, lng: true, hours: true, photoUrl: true },
    });

    return NextResponse.json({ spots });
  } catch (error) {
    const code = (error as any)?.code;
    console.error('Safe spots GET error:', error);

    // P2021 = table does not exist yet on a fresh/empty database.
    if (code === 'P2021' && (await ensureSafeSpotTable())) {
      try {
        const spots = await prisma.safeSpot.findMany({
          where: { active: true },
          orderBy: { name: 'asc' },
          select: { id: true, name: true, note: true, lat: true, lng: true, hours: true, photoUrl: true },
        });
        return NextResponse.json({ spots });
      } catch (retryError) {
        console.error('Safe spots retry error:', retryError);
      }
    }

    // Always return the canonical spots rather than a 500 so the Safe Map works.
    return NextResponse.json({ spots: canonicalSpots(), fallback: true });
  }
}
