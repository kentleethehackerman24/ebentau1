import { revalidatePath, revalidateTag } from 'next/cache';

export type PlatformCacheTag =
  | 'listings'
  | 'events'
  | 'promotions'
  | 'needs'
  | 'tutors'
  | 'businesses'
  | 'safe-spots'
  | 'hazards'
  | 'categories';

const TAG_PATHS: Record<PlatformCacheTag, string[]> = {
  listings: ['/home', '/marketplace'],
  events: ['/', '/home', '/events'],
  promotions: ['/', '/home', '/events', '/promotions'],
  needs: ['/home', '/needs'],
  tutors: ['/home', '/tutoring'],
  businesses: ['/businesses'],
  'safe-spots': ['/safe-map'],
  hazards: ['/safe-map'],
  categories: ['/marketplace', '/needs'],
};

/** Invalidate cached read data and any cached page HTML that shows it. */
export function revalidatePlatform(...tags: PlatformCacheTag[]) {
  for (const tag of tags) {
    revalidateTag(tag);
    for (const path of TAG_PATHS[tag]) {
      revalidatePath(path);
    }
  }
}
