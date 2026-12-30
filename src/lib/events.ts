import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import type { HomeEvent } from '@/components/home/EventSlideshow';

async function fetchPublishedEvents(take: number) {
  return prisma.event.findMany({
    where: {
      status: 'APPROVED',
      endsAt: { gte: new Date() },
    },
    include: {
      organizer: { select: { fullName: true } },
      business: { select: { name: true } },
    },
    orderBy: { startsAt: 'asc' },
    take,
  });
}

const cachedPublishedEvents = unstable_cache(fetchPublishedEvents, ['published-events'], {
  revalidate: 30,
  tags: ['events'],
});

/**
 * Events that members can see: an admin has approved them and they have not
 * ended yet. An event that has already started but is still running stays
 * published, so approving/creating an event never makes it vanish from the
 * calendar or the home-page slideshow.
 */
export async function getPublishedEvents(take = 4) {
  const events = await cachedPublishedEvents(take);
  // unstable_cache stores JSON, so restore Date fields for callers.
  return events.map((event) => ({
    ...event,
    startsAt: new Date(event.startsAt),
    endsAt: event.endsAt ? new Date(event.endsAt) : null,
    createdAt: new Date(event.createdAt),
    updatedAt: new Date(event.updatedAt),
  }));
}

export function toHomeEvents(
  events: Awaited<ReturnType<typeof getPublishedEvents>>
): HomeEvent[] {
  return events.map((event) => ({
    id: event.id,
    title: event.title,
    description: event.description,
    type: event.type,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt ? event.endsAt.toISOString() : null,
    locationTag: event.locationTag || 'Campus',
    bannerUrl: event.bannerUrl ?? null,
  }));
}
