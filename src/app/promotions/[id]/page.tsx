import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  Star,
  Video,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

const PROMO_TYPES = {
  PRODUCT: { label: 'Product', icon: Star, color: 'bg-blue-100 text-blue-700' },
  POSTER: { label: 'Poster', icon: ImageIcon, color: 'bg-purple-100 text-purple-700' },
  VIDEO: { label: 'Video', icon: Video, color: 'bg-emerald-100 text-emerald-700' },
  ANNOUNCEMENT: { label: 'Announcement', icon: FileText, color: 'bg-amber-100 text-amber-700' },
};

export default async function PromotionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const isAdmin = (session?.user as any)?.role === 'ADMIN';

  const promo = await prisma.promotion.findUnique({
    where: { id },
    include: {
      owner: {
        select: {
          id: true,
          fullName: true,
          courseOrDept: true,
          trustScore: true,
          avatarUrl: true,
        },
      },
    },
  });

  if (!promo) {
    notFound();
  }
  // Only approved promotions are public; admins may preview other states.
  if (promo.status !== 'ACTIVE' && !isAdmin) {
    notFound();
  }

  const targetBusiness =
    promo.targetType === 'BUSINESS' && promo.targetId
      ? await prisma.business.findUnique({
          where: { id: promo.targetId },
          select: { name: true, slug: true, trustScore: true, logo: true },
        })
      : null;

  const config = PROMO_TYPES[promo.type as keyof typeof PROMO_TYPES] || {
    label: promo.type,
    icon: Star,
    color: 'bg-gray-100 text-gray-700',
  };
  const Icon = config.icon;
  const isVideoMedia = /\.(?:mp4|webm|mov)(?:$|\?)/i.test(promo.mediaKey || '');
  const ended = promo.endsAt < new Date();
  const trustScore = (targetBusiness?.trustScore ?? promo.owner.trustScore ?? 0).toFixed(1);
  const ownerInitials = promo.owner.fullName
    .split(' ')
    .map((name) => name[0])
    .join('')
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-[#f5faf6] px-4 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/promotions"
            className="inline-flex items-center gap-1.5 text-sm text-[#4b7a5e] hover:text-[#16a34a] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Promotions
          </Link>
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 text-sm text-[#4b7a5e] hover:text-[#16a34a] transition-colors"
          >
            Events &amp; Promotions
          </Link>
        </div>

        <div className="bg-white rounded-3xl border border-[#bbf7d0] overflow-hidden">
          {/* Media */}
          <div className="relative aspect-video w-full overflow-hidden bg-[#f0fdf4]">
            {promo.mediaKey ? (
              isVideoMedia ? (
                <video
                  src={promo.mediaKey}
                  controls
                  muted
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <img
                  src={promo.mediaKey}
                  alt={promo.title}
                  className="w-full h-full object-contain"
                />
              )
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Icon className="w-16 h-16 text-[#bbf7d0]" />
              </div>
            )}
            <span
              className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm ${config.color}`}
            >
              <Icon className="w-3.5 h-3.5" />
              {config.label}
            </span>
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-[#052e16]/85 text-white font-mono-data text-[10px] font-semibold">
              {ended
                ? `Ended ${new Date(promo.endsAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}`
                : `Until ${new Date(promo.endsAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}`}
            </span>
          </div>

          <div className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
              <div className="flex-1">
                <h1 className="font-display text-3xl font-black text-[#0c1f13]">{promo.title}</h1>
                {promo.status !== 'ACTIVE' && (
                  <span className="inline-flex mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800">
                    {promo.status.replace('_', ' ')}
                  </span>
                )}
              </div>
            </div>

            {/* Full Description */}
            <div className="p-4 sm:p-5 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] mb-6">
              <h2 className="font-display text-base font-bold text-[#0c1f13] mb-2">
                Promotion Description
              </h2>
              <p className="text-sm text-[#374151] leading-relaxed whitespace-pre-line">
                {promo.description || 'No description provided.'}
              </p>
            </div>

            {/* Promotion Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="p-4 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0]">
                <h3 className="font-semibold text-sm text-[#0c1f13] mb-3 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#16a34a]" />
                  Promotion Period
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2 text-[#4b7a5e]">
                    <Calendar className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                    <span>
                      Starts{' '}
                      {new Date(promo.startsAt).toLocaleDateString('en-PH', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-[#4b7a5e]">
                    <Clock className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                    <span>
                      {new Date(promo.startsAt).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
                      {' – '}
                      {new Date(promo.endsAt).toLocaleDateString('en-PH', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      {new Date(promo.endsAt).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 mt-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      ended ? 'bg-gray-100 text-gray-600' : 'bg-[#dcfce7] text-[#15803d]'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {ended ? 'This promotion has ended' : 'Active promotion'}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#bbf7d0]">
                <h3 className="font-semibold text-sm text-[#0c1f13] mb-3 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#16a34a]" />
                  Posted by
                </h3>
                {targetBusiness ? (
                  <Link href={`/businesses/${targetBusiness.slug}`} className="flex items-center gap-3 group">
                    <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                      {targetBusiness.logo ? (
                        <img src={targetBusiness.logo} alt="" className="w-full h-full object-cover rounded-xl" />
                      ) : (
                        <Building2 className="w-6 h-6 text-amber-700" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-semibold text-base text-[#0c1f13] group-hover:text-[#16a34a] transition-colors">
                        {targetBusiness.name}
                      </h4>
                      <p className="text-xs text-[#4b7a5e]">Student Business</p>
                      <span className="inline-flex items-center gap-1 mt-1 font-mono-data text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {trustScore}
                      </span>
                    </div>
                  </Link>
                ) : (
                  <Link href={`/profile/${promo.owner.id}`} className="flex items-center gap-3 group">
                    <div className="w-12 h-12 rounded-full bg-[#16a34a] text-white font-bold text-lg flex items-center justify-center font-mono-data overflow-hidden flex-shrink-0">
                      {promo.owner.avatarUrl ? (
                        <img src={promo.owner.avatarUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        ownerInitials
                      )}
                    </div>
                    <div>
                      <h4 className="font-semibold text-base text-[#0c1f13] group-hover:text-[#16a34a] transition-colors">
                        {promo.owner.fullName}
                      </h4>
                      <p className="text-xs text-[#4b7a5e]">{promo.owner.courseOrDept}</p>
                      <span className="inline-flex items-center gap-1 mt-1 font-mono-data text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {trustScore}
                      </span>
                    </div>
                  </Link>
                )}
              </div>
            </div>

            {isVideoMedia && promo.mediaKey && (
              <a
                href={promo.mediaKey}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803d] hover:underline"
              >
                <Video className="w-3.5 h-3.5" />
                Open video in new tab
              </a>
            )}
          </div>
        </div>

        {/* Footer link */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/promotions"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#bbf7d0] bg-white text-sm font-semibold text-[#4b7a5e] hover:border-[#16a34a] hover:text-[#16a34a] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            More Promotions
          </Link>
        </div>
      </div>
    </div>
  );
}
