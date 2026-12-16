--
-- PostgreSQL database dump
--


-- Dumped from database version 16.15
-- Dumped by pg_dump version 16.15

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: DisputeStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."DisputeStatus" AS ENUM (
    'OPEN',
    'INVESTIGATING',
    'RESOLVED_REFUND',
    'RESOLVED_RELEASE',
    'DISMISSED'
);


--
-- Name: EventType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."EventType" AS ENUM (
    'SELLING_EVENT',
    'POPUP_SHOP',
    'PRODUCT_LAUNCH',
    'CAMPUS_PROMO'
);


--
-- Name: ItemCondition; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ItemCondition" AS ENUM (
    'NEW',
    'USED_GOOD',
    'USED_FAIR',
    'UPCYCLED',
    'DIGITAL'
);


--
-- Name: ListingStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ListingStatus" AS ENUM (
    'DRAFT',
    'ACTIVE',
    'SOLD_OUT',
    'HIDDEN',
    'REMOVED',
    'PENDING_REVIEW',
    'REJECTED'
);


--
-- Name: ListingType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ListingType" AS ENUM (
    'PRODUCT',
    'SERVICE'
);


--
-- Name: NeedStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."NeedStatus" AS ENUM (
    'OPEN',
    'AWARDED',
    'CLOSED'
);


--
-- Name: OrderSource; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."OrderSource" AS ENUM (
    'LISTING',
    'PROPOSAL',
    'TUTORING',
    'COMMISSION'
);


--
-- Name: OrderStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."OrderStatus" AS ENUM (
    'PENDING_PAYMENT',
    'PAID_HELD',
    'READY_FOR_MEETUP',
    'IN_PROGRESS',
    'DELIVERED',
    'COMPLETED',
    'CANCELLED',
    'EXPIRED',
    'DISPUTED',
    'REFUND_PENDING',
    'REFUNDED',
    'PARTIALLY_REFUNDED'
);


--
-- Name: PaymentMethod; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PaymentMethod" AS ENUM (
    'PAYMONGO',
    'CASH_MEETUP'
);


--
-- Name: PaymentStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PaymentStatus" AS ENUM (
    'CREATED',
    'PAID',
    'FAILED',
    'REFUNDED',
    'PARTIALLY_REFUNDED'
);


--
-- Name: PayoutStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PayoutStatus" AS ENUM (
    'REQUESTED',
    'PROCESSING',
    'PAID',
    'REJECTED',
    'FAILED'
);


--
-- Name: PromoType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PromoType" AS ENUM (
    'PRODUCT',
    'POSTER',
    'VIDEO',
    'ANNOUNCEMENT'
);


--
-- Name: ReportStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ReportStatus" AS ENUM (
    'OPEN',
    'REVIEWING',
    'UPHELD',
    'DISMISSED'
);


--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'STUDENT',
    'EMPLOYEE',
    'ADMIN',
    'MODERATOR'
);


--
-- Name: SanctionType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SanctionType" AS ENUM (
    'WARNING',
    'TRUST_PENALTY',
    'LISTING_REMOVED',
    'RESTRICTION',
    'SUSPENSION'
);


--
-- Name: SessionStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SessionStatus" AS ENUM (
    'REQUESTED',
    'CONFIRMED',
    'COMPLETED',
    'CANCELLED'
);


--
-- Name: TutorStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."TutorStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED'
);


--
-- Name: TutoringMode; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."TutoringMode" AS ENUM (
    'SAFE_SPOT',
    'ONLINE'
);


--
-- Name: UserStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."UserStatus" AS ENUM (
    'PENDING',
    'VERIFIED',
    'REJECTED',
    'SUSPENDED',
    'BANNED'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Appeal; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Appeal" (
    id text NOT NULL,
    "sanctionId" text NOT NULL,
    "userId" text NOT NULL,
    message text NOT NULL,
    status text DEFAULT 'PENDING'::text NOT NULL,
    "reviewerNotes" text,
    "reviewedById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: AssistantChat; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AssistantChat" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "messagesJson" jsonb NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: AuditLog; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AuditLog" (
    id text NOT NULL,
    "actorId" text,
    action text NOT NULL,
    "entityType" text NOT NULL,
    "entityId" text,
    "metaJson" jsonb,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Block; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Block" (
    id text NOT NULL,
    "blockerId" text NOT NULL,
    "blockedId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Business; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Business" (
    id text NOT NULL,
    "ownerId" text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    logo text,
    banner text,
    description text,
    categories jsonb,
    socials jsonb,
    "trustScore" double precision DEFAULT 4.0 NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: BusinessSupporter; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."BusinessSupporter" (
    id text NOT NULL,
    "businessId" text NOT NULL,
    "userId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: CartItem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."CartItem" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "listingId" text NOT NULL,
    qty integer DEFAULT 1 NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Category; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Category" (
    id text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    type text DEFAULT 'MARKETPLACE'::text NOT NULL
);


--
-- Name: Conversation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Conversation" (
    id text NOT NULL,
    type text DEFAULT 'DIRECT'::text NOT NULL,
    "orderId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: ConversationMember; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ConversationMember" (
    id text NOT NULL,
    "conversationId" text NOT NULL,
    "userId" text NOT NULL,
    "lastReadAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    hidden boolean DEFAULT false NOT NULL,
    "hiddenAt" timestamp(3) without time zone
);


--
-- Name: Dispute; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Dispute" (
    id text NOT NULL,
    "orderId" text NOT NULL,
    "openedById" text NOT NULL,
    reason text NOT NULL,
    "evidenceUrls" jsonb,
    status public."DisputeStatus" DEFAULT 'OPEN'::public."DisputeStatus" NOT NULL,
    "resolutionNotes" text,
    "resolvedById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Event; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Event" (
    id text NOT NULL,
    "organizerUserId" text,
    "businessId" text,
    title text NOT NULL,
    description text NOT NULL,
    type public."EventType" DEFAULT 'SELLING_EVENT'::public."EventType" NOT NULL,
    "startsAt" timestamp(3) without time zone NOT NULL,
    "endsAt" timestamp(3) without time zone NOT NULL,
    "locationTag" text NOT NULL,
    "spotId" text,
    "bannerUrl" text,
    status text DEFAULT 'APPROVED'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: EventRsvp; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."EventRsvp" (
    id text NOT NULL,
    "eventId" text NOT NULL,
    "userId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Favorite; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Favorite" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "listingId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: HazardSpot; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."HazardSpot" (
    id text NOT NULL,
    name text NOT NULL,
    reason text NOT NULL,
    tip text,
    "pinX" double precision,
    "pinY" double precision,
    active boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: LedgerEntry; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."LedgerEntry" (
    id text NOT NULL,
    "walletId" text,
    "orderId" text,
    type text NOT NULL,
    "amountCentavos" integer NOT NULL,
    "balanceAfter" integer NOT NULL,
    description text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Listing; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Listing" (
    id text NOT NULL,
    "sellerId" text NOT NULL,
    "businessId" text,
    type public."ListingType" DEFAULT 'PRODUCT'::public."ListingType" NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    "categoryId" text NOT NULL,
    condition public."ItemCondition" DEFAULT 'USED_GOOD'::public."ItemCondition" NOT NULL,
    "priceCentavos" integer NOT NULL,
    stock integer DEFAULT 1 NOT NULL,
    slots integer DEFAULT 0 NOT NULL,
    "turnaroundDays" integer DEFAULT 1 NOT NULL,
    status public."ListingStatus" DEFAULT 'PENDING_REVIEW'::public."ListingStatus" NOT NULL,
    views integer DEFAULT 0 NOT NULL,
    "meetupSpotIds" jsonb,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "rejectionReason" text,
    "reviewedAt" timestamp(3) without time zone,
    "reviewedById" text
);


--
-- Name: ListingMedia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ListingMedia" (
    id text NOT NULL,
    "listingId" text NOT NULL,
    kind text DEFAULT 'IMAGE'::text NOT NULL,
    url text NOT NULL,
    "order" integer DEFAULT 0 NOT NULL
);


--
-- Name: Material; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Material" (
    id text NOT NULL,
    "ownerId" text NOT NULL,
    title text NOT NULL,
    subject text NOT NULL,
    "fileKey" text NOT NULL,
    "watermarkedKey" text,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    "downloadsCount" integer DEFAULT 0 NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Message; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Message" (
    id text NOT NULL,
    "conversationId" text NOT NULL,
    "senderId" text NOT NULL,
    type text DEFAULT 'TEXT'::text NOT NULL,
    body text NOT NULL,
    "mediaKey" text,
    "isRead" boolean DEFAULT false NOT NULL,
    "readAt" timestamp(3) without time zone,
    "listingId" text,
    "orderId" text,
    "replyToId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: NeedComment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."NeedComment" (
    id text NOT NULL,
    "threadId" text NOT NULL,
    "authorId" text NOT NULL,
    "parentId" text,
    body text NOT NULL,
    "isProposal" boolean DEFAULT false NOT NULL,
    "priceCentavos" integer,
    "etaDays" integer,
    "listingId" text,
    attachments jsonb,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "likedBy" jsonb
);


--
-- Name: NeedMedia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."NeedMedia" (
    id text NOT NULL,
    "threadId" text NOT NULL,
    url text NOT NULL,
    kind text DEFAULT 'IMAGE'::text NOT NULL,
    "order" integer DEFAULT 0 NOT NULL
);


--
-- Name: NeedThread; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."NeedThread" (
    id text NOT NULL,
    "authorId" text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    "categoryId" text NOT NULL,
    "budgetMinCentavos" integer,
    "budgetMaxCentavos" integer,
    deadline timestamp(3) without time zone,
    status public."NeedStatus" DEFAULT 'OPEN'::public."NeedStatus" NOT NULL,
    "awardedProposalId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Notification; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Notification" (
    id text NOT NULL,
    "userId" text NOT NULL,
    type text NOT NULL,
    "payloadJson" jsonb NOT NULL,
    "isRead" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Order; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Order" (
    id text NOT NULL,
    "orderNumber" text NOT NULL,
    "buyerId" text NOT NULL,
    "sellerId" text NOT NULL,
    source public."OrderSource" DEFAULT 'LISTING'::public."OrderSource" NOT NULL,
    status public."OrderStatus" DEFAULT 'PENDING_PAYMENT'::public."OrderStatus" NOT NULL,
    "subtotalCentavos" integer NOT NULL,
    "feeCentavos" integer DEFAULT 0 NOT NULL,
    "totalCentavos" integer NOT NULL,
    "paymentMethod" public."PaymentMethod" DEFAULT 'PAYMONGO'::public."PaymentMethod" NOT NULL,
    "meetupSpotId" text,
    "meetupAt" timestamp(3) without time zone,
    "meetupCodeHash" text,
    "paymongoCheckoutId" text,
    "expiresAt" timestamp(3) without time zone,
    "completedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: OrderItem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."OrderItem" (
    id text NOT NULL,
    "orderId" text NOT NULL,
    "listingId" text,
    "titleSnapshot" text NOT NULL,
    "unitPriceCentavos" integer NOT NULL,
    qty integer DEFAULT 1 NOT NULL
);


--
-- Name: Payment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Payment" (
    id text NOT NULL,
    "orderId" text NOT NULL,
    provider text DEFAULT 'PAYMONGO'::text NOT NULL,
    "providerPaymentId" text,
    method text,
    status public."PaymentStatus" DEFAULT 'CREATED'::public."PaymentStatus" NOT NULL,
    "amountCentavos" integer NOT NULL,
    "rawJson" jsonb,
    "paidAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Payout; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Payout" (
    id text NOT NULL,
    "sellerId" text NOT NULL,
    "amountCentavos" integer NOT NULL,
    method text NOT NULL,
    "accountRef" text NOT NULL,
    status public."PayoutStatus" DEFAULT 'REQUESTED'::public."PayoutStatus" NOT NULL,
    "processedById" text,
    "processedAt" timestamp(3) without time zone,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Promotion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Promotion" (
    id text NOT NULL,
    "ownerId" text NOT NULL,
    type public."PromoType" DEFAULT 'PRODUCT'::public."PromoType" NOT NULL,
    title text NOT NULL,
    "mediaKey" text NOT NULL,
    "targetType" text,
    "targetId" text,
    "startsAt" timestamp(3) without time zone NOT NULL,
    "endsAt" timestamp(3) without time zone NOT NULL,
    status text DEFAULT 'PENDING_REVIEW'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Refund; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Refund" (
    id text NOT NULL,
    "paymentId" text NOT NULL,
    "amountCentavos" integer NOT NULL,
    reason text NOT NULL,
    "providerRefundId" text,
    status text DEFAULT 'PROCESSED'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Report; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Report" (
    id text NOT NULL,
    "reporterId" text NOT NULL,
    "targetType" text NOT NULL,
    "targetId" text NOT NULL,
    reason text NOT NULL,
    description text NOT NULL,
    evidence jsonb,
    status public."ReportStatus" DEFAULT 'OPEN'::public."ReportStatus" NOT NULL,
    "handledById" text,
    "resolutionNotes" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Review; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Review" (
    id text NOT NULL,
    "orderId" text NOT NULL,
    "reviewerId" text NOT NULL,
    "revieweeId" text NOT NULL,
    rating integer DEFAULT 5 NOT NULL,
    text text NOT NULL,
    "mediaUrls" jsonb,
    "sellerReply" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: SafeSpot; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."SafeSpot" (
    id text NOT NULL,
    name text NOT NULL,
    note text NOT NULL,
    lat double precision NOT NULL,
    lng double precision NOT NULL,
    "photoUrl" text,
    hours text,
    active boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "pinX" double precision,
    "pinY" double precision
);


--
-- Name: Sanction; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Sanction" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "reportId" text,
    type public."SanctionType" DEFAULT 'WARNING'::public."SanctionType" NOT NULL,
    reason text NOT NULL,
    "expiresAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: SellerProfile; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."SellerProfile" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "payoutMethod" text NOT NULL,
    "payoutAccountName" text NOT NULL,
    "payoutAccountNumberEncrypted" text NOT NULL,
    "agreedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Setting; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Setting" (
    key text NOT NULL,
    "valueJson" jsonb NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: TutorAvailability; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."TutorAvailability" (
    id text NOT NULL,
    "tutorId" text NOT NULL,
    weekday integer NOT NULL,
    "startTime" text NOT NULL,
    "endTime" text NOT NULL
);


--
-- Name: TutorProfile; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."TutorProfile" (
    id text NOT NULL,
    "userId" text NOT NULL,
    subjects jsonb NOT NULL,
    "rateCentavos" integer DEFAULT 0 NOT NULL,
    "isFree" boolean DEFAULT false NOT NULL,
    bio text NOT NULL,
    status public."TutorStatus" DEFAULT 'PENDING'::public."TutorStatus" NOT NULL,
    "integrityAgreedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: TutoringSession; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."TutoringSession" (
    id text NOT NULL,
    "tutorId" text NOT NULL,
    "learnerId" text NOT NULL,
    subject text NOT NULL,
    "startsAt" timestamp(3) without time zone NOT NULL,
    "endsAt" timestamp(3) without time zone NOT NULL,
    mode public."TutoringMode" DEFAULT 'SAFE_SPOT'::public."TutoringMode" NOT NULL,
    "spotId" text,
    "onlineLink" text,
    status public."SessionStatus" DEFAULT 'REQUESTED'::public."SessionStatus" NOT NULL,
    "orderId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: User; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."User" (
    id text NOT NULL,
    role public."Role" DEFAULT 'STUDENT'::public."Role" NOT NULL,
    status public."UserStatus" DEFAULT 'PENDING'::public."UserStatus" NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    "fullName" text NOT NULL,
    "schoolIdNumber" text NOT NULL,
    "idPhotoKey" text,
    "courseOrDept" text NOT NULL,
    phone text NOT NULL,
    "avatarUrl" text,
    bio text,
    "socialHandle" text,
    "trustScore" double precision DEFAULT 0 NOT NULL,
    "trustInputsJson" jsonb,
    "restrictedUntil" timestamp(3) without time zone,
    "rejectionReason" text,
    "emailVerified" timestamp(3) without time zone,
    "emailVerificationToken" text,
    "emailVerificationExpires" timestamp(3) without time zone,
    "passwordResetToken" text,
    "passwordResetExpires" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "messagingRestrictedUntil" timestamp(3) without time zone,
    "featuresRestrictedUntil" timestamp(3) without time zone,
    username text,
    "coverUrl" text
);


--
-- Name: Wallet; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Wallet" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "balanceCentavos" integer DEFAULT 0 NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: WebhookEvent; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."WebhookEvent" (
    id text NOT NULL,
    provider text DEFAULT 'PAYMONGO'::text NOT NULL,
    "eventId" text NOT NULL,
    type text NOT NULL,
    "payloadJson" jsonb NOT NULL,
    "processedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Data for Name: Appeal; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: AssistantChat; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: AuditLog; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Block; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Business; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: BusinessSupporter; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: CartItem; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Category; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."Category" VALUES ('cmxqd11or0000ns5hekscqz0o', 'Electronics', 'electronics', 'MARKETPLACE');
INSERT INTO public."Category" VALUES ('cmxqd11p90001ns5htonxzh4x', 'Art & Crafts', 'art-crafts', 'MARKETPLACE');
INSERT INTO public."Category" VALUES ('cmxqd11po0002ns5hyxujss08', 'Dorm Items', 'dorm-items', 'MARKETPLACE');
INSERT INTO public."Category" VALUES ('cmxqd11pt0003ns5hdv4e0j6o', 'Commissions', 'commissions', 'SERVICE');
INSERT INTO public."Category" VALUES ('cmxqd11pv0004ns5helwap9bo', 'Other Services', 'other-services', 'SERVICE');
INSERT INTO public."Category" VALUES ('cmxqd11qs0005ns5h0uoyvwqm', 'Campus Services', 'campus-services', 'SERVICE');
INSERT INTO public."Category" VALUES ('cmxqd129z0006ns5hh6x1z1d0', 'General', 'general', 'NEED');
INSERT INTO public."Category" VALUES ('cmxqd12bx0007ns5hgn7xz1sq', 'Need a Service', 'need-a-service', 'NEED');
INSERT INTO public."Category" VALUES ('cmxqd12dg0008ns5h0roxj8lz', 'Looking to Buy', 'looking-to-buy', 'NEED');
INSERT INTO public."Category" VALUES ('cmxqd12f90009ns5hkwl44nsx', 'Other', 'other', 'NEED');
INSERT INTO public."Category" VALUES ('cmxqd12io000ans5hdi9izg3t', 'Uniforms & Wear', 'uniforms-wear', 'MARKETPLACE');
INSERT INTO public."Category" VALUES ('cmxqd12nh000bns5hmh43pbjy', 'Books & Notes', 'books-notes', 'MARKETPLACE');
INSERT INTO public."Category" VALUES ('cmxqd12p6000cns5hbijwx73a', 'Others', 'others', 'MARKETPLACE');
INSERT INTO public."Category" VALUES ('cmxqd12p9000dns5hzve92rp1', 'Food & Treats', 'food-treats', 'MARKETPLACE');


--
-- Data for Name: Conversation; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: ConversationMember; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Dispute; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Event; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."Event" VALUES ('event-study-skills-fair-2026', 'cmxqd143t000qns5hy5cpaax3', NULL, 'Thesis & Study Skills Fair', 'Learn research shortcuts, citation tools, and exam prep tips from peer tutors and the University Library team. Free for all verified TAU students.', 'CAMPUS_PROMO', '2026-12-18 05:00:00', '2026-12-18 08:00:00', 'University Library Conference Room', NULL, '/images/events/study-skills-fair.jpg', 'APPROVED', '2026-12-16 16:43:54.969', '2026-12-16 16:43:54.969');
INSERT INTO public."Event" VALUES ('event-spring-sellout-2026', 'cmxqd143t000qns5hy5cpaax3', NULL, 'TAU Spring Sell-Out: Books & Gear', 'Campus-wide sale of textbooks, notes, gadgets, and dorm essentials. Bring your unused items and find great deals from fellow TAU students.', 'CAMPUS_PROMO', '2026-12-12 01:00:00', '2026-12-12 09:00:00', 'Administration Building Atrium', NULL, '/images/events/spring-sellout.jpg', 'APPROVED', '2026-12-16 16:43:54.969', '2026-12-16 16:43:54.969');
INSERT INTO public."Event" VALUES ('event-campus-food-fest-2026', 'cmxqd143t000qns5hy5cpaax3', NULL, 'Campus Food Fest: Turon & Treats', 'Student food businesses serve freshly made turon, banana cue, and other campus favorites. Pre-order through the marketplace or buy on site.', 'POPUP_SHOP', '2026-12-20 02:00:00', '2026-12-20 10:00:00', 'Campus Food Court', NULL, '/images/events/campus-food-fest.jpg', 'APPROVED', '2026-12-16 16:43:54.976', '2026-12-16 16:43:54.976');


--
-- Data for Name: EventRsvp; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Favorite; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: HazardSpot; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."HazardSpot" VALUES ('cmxqd12sm000mns5hdvijiv5s', 'Research and Production District', 'An active research and farm-production zone. During the Tue–Fri · 7:00 AM – 6:00 PM meetup window, vehicles, machinery, chemical sprays, and restricted trial plots are in operation, so visitors can walk into equipment paths or recently treated crops.', 'Enter only with staff permission and follow posted safety signage. Never use it as a shortcut between buildings.', 52, 35, true, '2026-12-16 16:43:53.062', '2026-12-16 16:43:53.062');
INSERT INTO public."HazardSpot" VALUES ('cmxqd12sm000ons5hqqg9m6n9', 'University Oval', 'A wide open field with uneven turf and little shelter. During the Tue–Fri · 7:00 AM – 6:00 PM meetup window, balls and athletes cross the area during games, the ground stays slippery after rain, and the open space makes it easy to lose sight of bags and belongings.', 'Stay on the paved walkways around the oval and never cut across the field during games or after rain.', 18.5, 84.5, true, '2026-12-16 16:43:53.062', '2026-12-16 16:43:53.062');
INSERT INTO public."HazardSpot" VALUES ('cmxqd12sm000pns5hqmpsv3q5', 'Bamboo Park', 'Dense bamboo and tall vegetation block sightlines and muffle sound. Even during the Tue–Fri · 7:00 AM – 6:00 PM meetup window, the shaded interior has very low visibility and no CCTV coverage, and it is a known loitering spot; pests and snakes may also be present in the grove.', 'Keep to the open perimeter and do not enter the grove alone during meetup hours.', 68.5, 33, true, '2026-12-16 16:43:53.062', '2026-12-16 16:43:53.062');
INSERT INTO public."HazardSpot" VALUES ('cmxqd12sm000lns5h1tscs4re', 'Lover''s Lane', 'A secluded, tree-lined walkway with low foot traffic even during the Tue–Fri · 7:00 AM – 6:00 PM meetup window. Dense shrubs create blind corners, so it is easy to be approached without warning and hard for guards or CCTV to see what is happening.', 'Avoid walking through alone during meetup hours. Use the busy Main Gate or Administration route instead.', 38, 52, true, '2026-12-16 16:43:53.062', '2026-12-16 16:43:53.062');
INSERT INTO public."HazardSpot" VALUES ('cmxqd12sm000nns5h09eupz0i', 'Agro-Ecotourism', 'Open farm and eco-trail area with uneven ground, irrigation canals, ponds, and free-roaming animals. During the Tue–Fri · 7:00 AM – 6:00 PM meetup window, trails are exposed to heat and rain, and cell signal can be weak, so help may be slow to arrive in an emergency.', 'Visit in groups during meetup hours, wear closed shoes, and stay on marked trails.', 21, 40, true, '2026-12-16 16:43:53.062', '2026-12-16 16:43:53.062');


--
-- Data for Name: LedgerEntry; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Listing; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."Listing" VALUES ('cmxqd14560013ns5hj8jnn9fu', 'cmxqd144v000xns5h3h6qk6xg', NULL, 'PRODUCT', 'Casio fx-991ES Plus Scientific Calculator', 'Still works perfectly. Selling because I upgraded to fx-991CW. Includes pouch.', 'cmxqd11or0000ns5hekscqz0o', 'USED_GOOD', 85000, 1, 0, 1, 'ACTIVE', 0, NULL, '2026-12-16 16:43:54.81', '2026-12-16 16:43:54.81', NULL, NULL, NULL);
INSERT INTO public."Listing" VALUES ('cmxqd14560014ns5hqx8luw46', 'cmxqd144u000uns5hx1346ulg', NULL, 'PRODUCT', 'Calculus Early Transcendentals 8th Ed', 'Slightly highlighted but all pages intact. Includes solution manual photocopy.', 'cmxqd12nh000bns5hmh43pbjy', 'USED_GOOD', 45000, 1, 0, 1, 'ACTIVE', 0, NULL, '2026-12-16 16:43:54.81', '2026-12-16 16:43:54.81', NULL, NULL, NULL);
INSERT INTO public."Listing" VALUES ('cmxqd14560012ns5hxb8yrpm0', 'cmxqd144v000vns5h6l68ydbf', NULL, 'PRODUCT', 'TAU Official Embroidered Polo Shirt (Medium)', 'Brand new, still in packaging. Official TAU merch from university store.', 'cmxqd12io000ans5hdi9izg3t', 'NEW', 35000, 3, 0, 1, 'ACTIVE', 0, NULL, '2026-12-16 16:43:54.81', '2026-12-16 16:43:54.81', NULL, NULL, NULL);
INSERT INTO public."Listing" VALUES ('cmxqd14570019ns5hweyndbey', 'cmxqd144v000wns5hdr4ktbxu', NULL, 'PRODUCT', 'Handmade Crochet Sunflower Keychain', 'Handcrafted with love! Available in yellow, pink, and lavender. Great gift for friends.', 'cmxqd11p90001ns5htonxzh4x', 'NEW', 12000, 10, 0, 1, 'ACTIVE', 0, NULL, '2026-12-16 16:43:54.811', '2026-12-16 16:43:54.811', NULL, NULL, NULL);
INSERT INTO public."Listing" VALUES ('cmxqd145c001dns5he5z8pi20', 'cmxqd144v000yns5hujiq17fy', NULL, 'SERVICE', 'Logo Design & Branding for Student Orgs', 'I design logos, banners, and social media templates for student orgs and thesis projects. Turnaround: 3-5 days.', 'cmxqd11pt0003ns5hdv4e0j6o', 'DIGITAL', 50000, 1, 5, 5, 'ACTIVE', 0, NULL, '2026-12-16 16:43:54.816', '2026-12-16 16:43:54.816', NULL, NULL, NULL);
INSERT INTO public."Listing" VALUES ('cmxqd145c001fns5hjhq8o19e', 'cmxqd144u000uns5hx1346ulg', NULL, 'PRODUCT', 'Econ 201 Study Pack (Notes + Past Exams)', 'Complete semester notes, mind maps, and 3 past exam papers with answers. Great for finals prep.', 'cmxqd12nh000bns5hmh43pbjy', 'DIGITAL', 15000, 999, 0, 1, 'ACTIVE', 0, NULL, '2026-12-16 16:43:54.816', '2026-12-16 16:43:54.816', NULL, NULL, NULL);
INSERT INTO public."Listing" VALUES ('cmxqd145d001ins5hc9xsmutb', 'cmxqd144l000rns5h3qoy144v', NULL, 'PRODUCT', 'Desk Lamp (LED, USB-powered)', 'Perfect for dorm study sessions. White light, adjustable brightness. Minor scratches.', 'cmxqd11po0002ns5hyxujss08', 'USED_FAIR', 25000, 1, 0, 1, 'ACTIVE', 0, NULL, '2026-12-16 16:43:54.818', '2026-12-16 16:43:54.818', NULL, NULL, NULL);
INSERT INTO public."Listing" VALUES ('cmxqd145f001lns5hng9r2ov1', 'cmxqd144l000sns5hl0dt78t7', NULL, 'PRODUCT', 'Homemade Turon & Banana Cue (Pre-order)', 'Fresh turon and banana cue every Friday! Order by Thursday 6 PM. ₱15 each, minimum 5 pieces.', 'cmxqd12p9000dns5hzve92rp1', 'NEW', 7500, 50, 0, 1, 'ACTIVE', 0, NULL, '2026-12-16 16:43:54.819', '2026-12-16 16:43:54.819', NULL, NULL, NULL);


--
-- Data for Name: ListingMedia; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."ListingMedia" VALUES ('cmxqd145e001jns5hcrvpavl7', 'cmxqd145d001ins5hc9xsmutb', 'IMAGE', '/images/products/led-desk-lamp.jpg', 0);
INSERT INTO public."ListingMedia" VALUES ('cmxqd145c001ens5hkz1w1bvs', 'cmxqd145c001dns5he5z8pi20', 'IMAGE', '/images/products/logo-design.jpg', 0);
INSERT INTO public."ListingMedia" VALUES ('cmxqd14560015ns5hmlevujap', 'cmxqd14560012ns5hxb8yrpm0', 'IMAGE', '/images/products/tau-polo-shirt.jpg', 0);
INSERT INTO public."ListingMedia" VALUES ('cmxqd14560017ns5h6fjvfq27', 'cmxqd14560013ns5hj8jnn9fu', 'IMAGE', '/images/products/scientific-calculator.jpg', 0);
INSERT INTO public."ListingMedia" VALUES ('cmxqd145c001gns5h6pl0o0yz', 'cmxqd145c001fns5hjhq8o19e', 'IMAGE', '/images/products/econ-study-pack.jpg', 0);
INSERT INTO public."ListingMedia" VALUES ('cmxqd1457001ans5he2mada7q', 'cmxqd14570019ns5hweyndbey', 'IMAGE', '/images/products/crochet-keychain.jpg', 0);
INSERT INTO public."ListingMedia" VALUES ('cmxqd14560016ns5hfu07xj4h', 'cmxqd14560014ns5hqx8luw46', 'IMAGE', '/images/products/calculus-book.jpg', 0);
INSERT INTO public."ListingMedia" VALUES ('cmxqd145f001mns5hus6uqc08', 'cmxqd145f001lns5hng9r2ov1', 'IMAGE', '/images/products/turon-banana-cue.jpg', 0);


--
-- Data for Name: Material; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Message; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: NeedComment; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: NeedMedia; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: NeedThread; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."NeedThread" VALUES ('cmxqd14b1001rns5h0z4hrjnh', 'cmxqd144v000vns5h6l68ydbf', 'Need someone to print & bind my thesis manuscript', 'Final defense is next week. Need 5 copies, hardbound, A4. Can anyone recommend or offer this service?', 'cmxqd12bx0007ns5hgn7xz1sq', 50000, 80000, NULL, 'OPEN', NULL, '2026-12-16 16:43:55.022', '2026-12-16 16:43:55.022');
INSERT INTO public."NeedThread" VALUES ('cmxqd14b1001qns5hkv5e55pf', 'cmxqd144v000yns5hujiq17fy', 'Free SAP notes for ABM/Accounting students?', 'Does anyone have notes or reviewers for SAP certification prep? Willing to trade my Marketing Management notes.', 'cmxqd129z0006ns5hh6x1z1d0', NULL, NULL, NULL, 'OPEN', NULL, '2026-12-16 16:43:55.022', '2026-12-16 16:43:55.022');
INSERT INTO public."NeedThread" VALUES ('cmxqd14b1001sns5hg704f39z', 'cmxqd144o000tns5hfk3cvgbc', 'Looking for a working Arduino Uno board', 'Need an Arduino Uno for our IoT thesis project. Must be in working condition. Budget flexible. Anyone selling or lending?', 'cmxqd12dg0008ns5h0roxj8lz', 30000, 60000, NULL, 'OPEN', NULL, '2026-12-16 16:43:55.022', '2026-12-16 16:43:55.022');


--
-- Data for Name: Notification; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Order; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: OrderItem; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Payment; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Payout; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Promotion; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Refund; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Report; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Review; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: SafeSpot; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."SafeSpot" VALUES ('cmxqd12ps000fns5hwetvis7y', 'Main Gate Guard Post', 'Guarded campus entrance with CCTV. Best for handovers during the Tue–Fri · 7:00 AM – 6:00 PM meetup window.', 15.63392, 120.41453, NULL, 'Tue–Fri · 7:00 AM – 6:00 PM', true, '2026-12-16 16:43:52.961', 25, 73.5);
INSERT INTO public."SafeSpot" VALUES ('cmxqd12ps000ens5hfmg0wycy', 'Administration Building', 'Administrative offices and front desk. Busy during the Tue–Fri · 7:00 AM – 6:00 PM meetup window, with guards and CCTV nearby.', 15.63505, 120.41504, NULL, 'Tue–Fri · 7:00 AM – 6:00 PM', true, '2026-12-16 16:43:52.961', 26, 63.5);
INSERT INTO public."SafeSpot" VALUES ('cmxqd12r3000gns5hqd9f1i2b', 'University Library', 'Quiet, well-lit area at the library entrance. Ideal for books, notes and study materials during the Tue–Fri · 7:00 AM – 6:00 PM meetup window.', 15.635631, 120.415718, NULL, 'Tue–Fri · 7:00 AM – 6:00 PM', true, '2026-12-16 16:43:53.008', 33, 68.5);
INSERT INTO public."SafeSpot" VALUES ('cmxqd12r3000hns5hj2mfqifl', 'University Lagoon', 'Open area beside the campus lagoon. Good for small item exchanges during the Tue–Fri · 7:00 AM – 6:00 PM meetup window.', 15.63461, 120.41597, NULL, 'Tue–Fri · 7:00 AM – 6:00 PM', true, '2026-12-16 16:43:53.008', 11, 78);
INSERT INTO public."SafeSpot" VALUES ('cmxqd12r5000ins5hm09xz33v', 'GOT Gym', 'Covered, high-traffic area beside the gym. Suitable for larger items and sports equipment during the Tue–Fri · 7:00 AM – 6:00 PM meetup window.', 15.63422, 120.41638, NULL, 'Tue–Fri · 7:00 AM – 6:00 PM', true, '2026-12-16 16:43:53.01', 18, 77);
INSERT INTO public."SafeSpot" VALUES ('cmxqd12r5000jns5hac2l9498', '7/11 TAU', 'Convenience store near the campus gate. CCTV monitored with steady student foot traffic during the Tue–Fri · 7:00 AM – 6:00 PM meetup window.', 15.63478, 120.41246, NULL, 'Tue–Fri · 7:00 AM – 6:00 PM', true, '2026-12-16 16:43:53.01', 10, 66.5);
INSERT INTO public."SafeSpot" VALUES ('cmxqd12r6000kns5hn0zmzx0k', 'TAU Agribusiness', 'Agribusiness building area. Convenient for produce and bulky item meetups during the Tue–Fri · 7:00 AM – 6:00 PM meetup window.', 15.63561, 120.41682, NULL, 'Tue–Fri · 7:00 AM – 6:00 PM', true, '2026-12-16 16:43:53.01', 19.5, 60);


--
-- Data for Name: Sanction; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: SellerProfile; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: Setting; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."Setting" VALUES ('platform_fee_bps', '0', '2026-12-16 16:43:55.111');
INSERT INTO public."Setting" VALUES ('order_expiry_minutes', '30', '2026-12-16 16:43:55.111');
INSERT INTO public."Setting" VALUES ('auto_release_hours', '72', '2026-12-16 16:43:55.111');
INSERT INTO public."Setting" VALUES ('dispute_window_hours', '72', '2026-12-16 16:43:55.111');
INSERT INTO public."Setting" VALUES ('allowed_email_domains', '[]', '2026-12-16 16:43:55.111');
INSERT INTO public."Setting" VALUES ('paymongo_mode', '"test"', '2026-12-16 16:43:55.111');


--
-- Data for Name: TutorAvailability; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."TutorAvailability" VALUES ('cmxqd14b90024ns5hm0y2t3s9', 'cmxqd14b90023ns5hssecgv1n', 1, '15:00', '17:00');
INSERT INTO public."TutorAvailability" VALUES ('cmxqd14b90025ns5hue6s0l3z', 'cmxqd14b90023ns5hssecgv1n', 3, '15:00', '17:00');
INSERT INTO public."TutorAvailability" VALUES ('cmxqd14b8001wns5hc4ftdfwz', 'cmxqd14b8001uns5hllnkadms', 1, '09:00', '11:00');
INSERT INTO public."TutorAvailability" VALUES ('cmxqd14b8001yns5hf5t5a16v', 'cmxqd14b8001uns5hllnkadms', 3, '14:00', '16:00');
INSERT INTO public."TutorAvailability" VALUES ('cmxqd14b8001zns5hglvym46f', 'cmxqd14b8001uns5hllnkadms', 5, '10:00', '12:00');
INSERT INTO public."TutorAvailability" VALUES ('cmxqd14b80020ns5heyt50512', 'cmxqd14b8001xns5hxgumyynu', 2, '13:00', '15:00');
INSERT INTO public."TutorAvailability" VALUES ('cmxqd14b80021ns5his5s5wp9', 'cmxqd14b8001xns5hxgumyynu', 4, '09:00', '11:00');


--
-- Data for Name: TutorProfile; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."TutorProfile" VALUES ('cmxqd14b8001uns5hllnkadms', 'cmxqd144u000uns5hx1346ulg', '["Data Structures", "Algorithms", "Java Programming"]', 15000, false, 'BSCS Dean''s Lister. I explain concepts using visual diagrams and step-by-step code walkthroughs. No homework solving!', 'APPROVED', '2026-12-16 16:43:55.029', '2026-12-16 16:43:55.029', '2026-12-16 16:43:55.029');
INSERT INTO public."TutorProfile" VALUES ('cmxqd14b8001xns5hxgumyynu', 'cmxqd144v000xns5h3h6qk6xg', '["Calculus 1", "Calculus 2", "Physics", "Engineering Mechanics"]', 20000, false, 'Engineering student, 4 semesters of tutoring experience. I use real-world examples to make math intuitive.', 'APPROVED', '2026-12-16 16:43:55.029', '2026-12-16 16:43:55.029', '2026-12-16 16:43:55.029');
INSERT INTO public."TutorProfile" VALUES ('cmxqd14b90023ns5hssecgv1n', 'cmxqd144v000yns5hujiq17fy', '["Academic Writing", "Research Methods", "APA Formatting"]', 0, true, 'Education major with a passion for writing. Free tutoring to help fellow students with thesis writing and research methodology.', 'APPROVED', '2026-12-16 16:43:55.029', '2026-12-16 16:43:55.029', '2026-12-16 16:43:55.029');


--
-- Data for Name: TutoringSession; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public."User" VALUES ('cmxqd143t000qns5hy5cpaax3', 'ADMIN', 'VERIFIED', 'admin@tau.edu.ph', '$2a$12$WAYPM6Cts5bm1XCzPpBi..YCRDOvPJ2hJHF6Bcfg/tCsq91ZB3R42', 'Admin TAU', 'TAU-ADM-001', NULL, 'OSAS', '09170000001', NULL, NULL, NULL, 1, '{"avgRating": 0, "disputeRate": 0, "ratingScore": null, "reviewCount": 0, "tenureScore": 0, "volumeScore": null, "disputeScore": null, "responseRate": null, "disputesCount": 0, "identityScore": 3, "responseScore": null, "accountAgeDays": 0, "completionRate": 0, "completionScore": null, "totalOrdersAsSeller": 0, "completedOrdersAsSeller": 0}', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 16:43:54.761', '2026-12-16 16:43:54.761', NULL, NULL, 'admin', NULL);
INSERT INTO public."User" VALUES ('cmxqd144l000rns5h3qoy144v', 'STUDENT', 'VERIFIED', 'kentlee@tau.edu.ph', '$2a$12$WAYPM6Cts5bm1XCzPpBi..YCRDOvPJ2hJHF6Bcfg/tCsq91ZB3R42', 'Kentlee Tomas', 'TAU-2024-0001', NULL, 'BSIT 3A', '09170000010', NULL, NULL, NULL, 1, '{"avgRating": 0, "disputeRate": 0, "ratingScore": null, "reviewCount": 0, "tenureScore": 0, "volumeScore": null, "disputeScore": null, "responseRate": null, "disputesCount": 0, "identityScore": 3, "responseScore": null, "accountAgeDays": 0, "completionRate": 0, "completionScore": null, "totalOrdersAsSeller": 0, "completedOrdersAsSeller": 0}', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 16:43:54.789', '2026-12-16 16:43:54.789', NULL, NULL, 'kentlee', NULL);
INSERT INTO public."User" VALUES ('cmxqd144o000tns5hfk3cvgbc', 'STUDENT', 'VERIFIED', 'james@tau.edu.ph', '$2a$12$WAYPM6Cts5bm1XCzPpBi..YCRDOvPJ2hJHF6Bcfg/tCsq91ZB3R42', 'James Lamorena', 'TAU-2024-0003', NULL, 'BSIT 3A', '09170000012', NULL, NULL, NULL, 1, '{"avgRating": 0, "disputeRate": 0, "ratingScore": null, "reviewCount": 0, "tenureScore": 0, "volumeScore": null, "disputeScore": null, "responseRate": null, "disputesCount": 0, "identityScore": 3, "responseScore": null, "accountAgeDays": 0, "completionRate": 0, "completionScore": null, "totalOrdersAsSeller": 0, "completedOrdersAsSeller": 0}', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 16:43:54.792', '2026-12-16 16:43:54.792', NULL, NULL, 'james', NULL);
INSERT INTO public."User" VALUES ('cmxqd144l000sns5hl0dt78t7', 'STUDENT', 'VERIFIED', 'abish@tau.edu.ph', '$2a$12$WAYPM6Cts5bm1XCzPpBi..YCRDOvPJ2hJHF6Bcfg/tCsq91ZB3R42', 'Abish Bete', 'TAU-2024-0002', NULL, 'BSIT 3A', '09170000011', NULL, NULL, NULL, 1, '{"avgRating": 0, "disputeRate": 0, "ratingScore": null, "reviewCount": 0, "tenureScore": 0, "volumeScore": null, "disputeScore": null, "responseRate": null, "disputesCount": 0, "identityScore": 3, "responseScore": null, "accountAgeDays": 0, "completionRate": 0, "completionScore": null, "totalOrdersAsSeller": 0, "completedOrdersAsSeller": 0}', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 16:43:54.79', '2026-12-16 16:43:54.79', NULL, NULL, 'abish', NULL);
INSERT INTO public."User" VALUES ('cmxqd144v000wns5hdr4ktbxu', 'STUDENT', 'VERIFIED', 'bea@tau.edu.ph', '$2a$12$WAYPM6Cts5bm1XCzPpBi..YCRDOvPJ2hJHF6Bcfg/tCsq91ZB3R42', 'Bea Villanueva', 'TAU-2024-0102', NULL, 'BSHM 1A', '09170000022', NULL, NULL, NULL, 1, '{"avgRating": 0, "disputeRate": 0, "ratingScore": null, "reviewCount": 0, "tenureScore": 0, "volumeScore": null, "disputeScore": null, "responseRate": null, "disputesCount": 0, "identityScore": 3, "responseScore": null, "accountAgeDays": 0, "completionRate": 0, "completionScore": null, "totalOrdersAsSeller": 0, "completedOrdersAsSeller": 0}', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 16:43:54.799', '2026-12-16 16:43:54.799', NULL, NULL, 'bea', NULL);
INSERT INTO public."User" VALUES ('cmxqd144v000vns5h6l68ydbf', 'STUDENT', 'VERIFIED', 'angela@tau.edu.ph', '$2a$12$WAYPM6Cts5bm1XCzPpBi..YCRDOvPJ2hJHF6Bcfg/tCsq91ZB3R42', 'Angela Cruz', 'TAU-2024-0101', NULL, 'BSA 2B', '09170000021', NULL, NULL, NULL, 1, '{"avgRating": 0, "disputeRate": 0, "ratingScore": null, "reviewCount": 0, "tenureScore": 0, "volumeScore": null, "disputeScore": null, "responseRate": null, "disputesCount": 0, "identityScore": 3, "responseScore": null, "accountAgeDays": 0, "completionRate": 0, "completionScore": null, "totalOrdersAsSeller": 0, "completedOrdersAsSeller": 0}', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 16:43:54.799', '2026-12-16 16:43:54.799', NULL, NULL, 'angela', NULL);
INSERT INTO public."User" VALUES ('cmxqd144v000xns5h3h6qk6xg', 'STUDENT', 'VERIFIED', 'christian@tau.edu.ph', '$2a$12$WAYPM6Cts5bm1XCzPpBi..YCRDOvPJ2hJHF6Bcfg/tCsq91ZB3R42', 'Christian Reyes', 'TAU-2024-0103', NULL, 'BSCE 4A', '09170000023', NULL, NULL, NULL, 1, '{"avgRating": 0, "disputeRate": 0, "ratingScore": null, "reviewCount": 0, "tenureScore": 0, "volumeScore": null, "disputeScore": null, "responseRate": null, "disputesCount": 0, "identityScore": 3, "responseScore": null, "accountAgeDays": 0, "completionRate": 0, "completionScore": null, "totalOrdersAsSeller": 0, "completedOrdersAsSeller": 0}', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 16:43:54.8', '2026-12-16 16:43:54.8', NULL, NULL, 'christian', NULL);
INSERT INTO public."User" VALUES ('cmxqd144v000yns5hujiq17fy', 'STUDENT', 'VERIFIED', 'maria@tau.edu.ph', '$2a$12$WAYPM6Cts5bm1XCzPpBi..YCRDOvPJ2hJHF6Bcfg/tCsq91ZB3R42', 'Maria Garcia', 'TAU-2024-0104', NULL, 'BSEd 3B', '09170000024', NULL, NULL, NULL, 1, '{"avgRating": 0, "disputeRate": 0, "ratingScore": null, "reviewCount": 0, "tenureScore": 0, "volumeScore": null, "disputeScore": null, "responseRate": null, "disputesCount": 0, "identityScore": 3, "responseScore": null, "accountAgeDays": 0, "completionRate": 0, "completionScore": null, "totalOrdersAsSeller": 0, "completedOrdersAsSeller": 0}', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 16:43:54.8', '2026-12-16 16:43:54.8', NULL, NULL, 'maria', NULL);
INSERT INTO public."User" VALUES ('cmxqd144u000uns5hx1346ulg', 'STUDENT', 'VERIFIED', 'marco@tau.edu.ph', '$2a$12$WAYPM6Cts5bm1XCzPpBi..YCRDOvPJ2hJHF6Bcfg/tCsq91ZB3R42', 'Marco Santos', 'TAU-2024-0100', NULL, 'BSCS 2A', '09170000020', NULL, NULL, NULL, 1, '{"avgRating": 0, "disputeRate": 0, "ratingScore": null, "reviewCount": 0, "tenureScore": 0, "volumeScore": null, "disputeScore": null, "responseRate": null, "disputesCount": 0, "identityScore": 3, "responseScore": null, "accountAgeDays": 0, "completionRate": 0, "completionScore": null, "totalOrdersAsSeller": 0, "completedOrdersAsSeller": 0}', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 16:43:54.793', '2026-12-16 16:43:54.793', NULL, NULL, 'marco', NULL);


--
-- Data for Name: Wallet; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: WebhookEvent; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public._prisma_migrations VALUES ('4d4700e5-f729-4f0d-a044-db529a44ad32', '643517f08a290fc41bfaf99d32c2277fddf92ed2583e3e66e53f60455b59afed', '2026-12-17 00:42:44.123362+08', '20261113145739_init', NULL, NULL, '2026-12-17 00:42:43.110846+08', 1);
INSERT INTO public._prisma_migrations VALUES ('aa5c6822-1cb5-4c2c-acee-4ae1ef386e82', 'c970ccb3ef3b0a5c195c8cf1e2727eee20f06709a8a659b3a60ad1b8b8b53178', '2026-12-17 00:42:44.577214+08', '20261124000000_user_username', NULL, NULL, '2026-12-17 00:42:44.568196+08', 1);
INSERT INTO public._prisma_migrations VALUES ('e4e752b5-80bc-4b86-b7c3-23e1af8f97a7', 'f6098f5d3719487211c1302d2d4dd8e96d4902f2532e74cfe53084c91995ff94', '2026-12-17 00:42:44.227684+08', '20261114164801_add_assistant_chat', NULL, NULL, '2026-12-17 00:42:44.141002+08', 1);
INSERT INTO public._prisma_migrations VALUES ('e6bf5119-ed0f-4de0-9725-7b7a24574505', 'df736aad2135037b813f7270901bfe133723ccc17c599d30edf7368990d0a91c', '2026-12-17 00:42:44.256546+08', '20261119120000_listing_review_status_enum', NULL, NULL, '2026-12-17 00:42:44.24019+08', 1);
INSERT INTO public._prisma_migrations VALUES ('bffa1c3f-ff8c-4ec0-88ba-1f7e030f25e2', 'b804309786f17b817883b6b84e3729776a1ba81fe430a10cb358e9c54a2313a9', '2026-12-17 00:42:44.286597+08', '20261119120100_listing_review_fields', NULL, NULL, '2026-12-17 00:42:44.269154+08', 1);
INSERT INTO public._prisma_migrations VALUES ('d5436504-c0a9-4e92-901c-3374c23ed744', '7a92dca941d1bfbf24e8f00579ecc764f49b0e47ada31bf5033d872058dc12c1', '2026-12-17 00:42:44.590749+08', '20261201000000_safe_spot_pins', NULL, NULL, '2026-12-17 00:42:44.587442+08', 1);
INSERT INTO public._prisma_migrations VALUES ('e6d4cf6f-9593-45cd-abb2-5ba1c179b5db', '2a5e3d5fe72a8678cd6507be418aa3c73026f177e32a773b59ec3852004fad65', '2026-12-17 00:42:44.303627+08', '20261120130000_conversation_hidden', NULL, NULL, '2026-12-17 00:42:44.299401+08', 1);
INSERT INTO public._prisma_migrations VALUES ('af4d5a5c-e724-4430-ae10-72c42519a082', 'a58b92ae5608936fc5ae32d84e3a8d3060f6f5827505b150407130f947a0ad33', '2026-12-17 00:42:44.323273+08', '20261120140000_conversation_hidden_at', NULL, NULL, '2026-12-17 00:42:44.320429+08', 1);
INSERT INTO public._prisma_migrations VALUES ('8f63a1fb-2bb0-48d0-bbda-bbd1a51bec20', 'fc4ec49ef89808683cbec3ecccd85f5615032f030a2c3e92f0fdbc55d8eca2f8', '2026-12-17 00:42:44.340813+08', '20261120150000_user_status_banned', NULL, NULL, '2026-12-17 00:42:44.333377+08', 1);
INSERT INTO public._prisma_migrations VALUES ('05616b22-b106-40a0-bf76-5586538409c0', '81aed0abe7a217e19ec7cc7419ccc9fa02f4dcf19678d49c14db43ecaf20817e', '2026-12-17 00:42:44.631409+08', '20261201010000_add_hazard_spots', NULL, NULL, '2026-12-17 00:42:44.615313+08', 1);
INSERT INTO public._prisma_migrations VALUES ('ecc0fad5-0b85-4ed0-95a4-5c0f5dc16aaa', '1a92c66b0ecca01ee148fba5abdf562fce658d836793dfd46b935070013a204a', '2026-12-17 00:42:44.360949+08', '20261120150100_user_restriction_fields', NULL, NULL, '2026-12-17 00:42:44.358319+08', 1);
INSERT INTO public._prisma_migrations VALUES ('1f241793-ef0a-46be-81b7-fef5a542fedc', '7686cee2132529277f903b25e3d451abf8a317d2d0109f4aa79e210b71bfb0ec', '2026-12-17 00:42:44.376208+08', '20261121000000_trust_score_no_default', NULL, NULL, '2026-12-17 00:42:44.372501+08', 1);
INSERT INTO public._prisma_migrations VALUES ('1b05a008-5200-4393-bd7a-171c318121e3', '85af24c37c91ce05bdc3bacbf8a9d6c08fb9abc06f1ac1d378bc5f5f46271ca6', '2026-12-17 00:42:44.400551+08', '20261122000000_proposal_likes', NULL, NULL, '2026-12-17 00:42:44.389644+08', 1);
INSERT INTO public._prisma_migrations VALUES ('bda1553e-3174-4270-9943-81c73f4b5136', '623abfff6a3d095cca084e666e4276da86f426ce2cb1c3b3ad9dcaf033244938', '2026-12-17 00:42:44.656577+08', '20261201020000_safe_map_meetup_window', NULL, NULL, '2026-12-17 00:42:44.648865+08', 1);
INSERT INTO public._prisma_migrations VALUES ('f579bffd-76bc-4886-8563-9d97368230ac', '8d2e65380bae79757bf9bc6519329c9cb3cfa5f778339e2ad0465ff4cc10644b', '2026-12-17 00:42:44.414112+08', '20261122010000_promotion_pending_review', NULL, NULL, '2026-12-17 00:42:44.409917+08', 1);
INSERT INTO public._prisma_migrations VALUES ('8e928b48-4a63-42ce-acea-ac824f25d02d', '7f0720c2efa53654161e1015f13bc0d34d866fb6c0c9c22eaea485a717b7ab33', '2026-12-17 00:42:44.440144+08', '20261122020000_promotion_optional_target', NULL, NULL, '2026-12-17 00:42:44.425007+08', 1);
INSERT INTO public._prisma_migrations VALUES ('c5dfc07e-df9e-4b21-b214-ab425b4fe8b3', '9ee6a68dff8db208e5c2de9f0eced4f4ba46747d4aaa0893b3442264d02c1ecf', '2026-12-17 00:42:44.566547+08', '20261123000000_performance_indexes', NULL, NULL, '2026-12-17 00:42:44.466709+08', 1);


--
-- Name: Appeal Appeal_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Appeal"
    ADD CONSTRAINT "Appeal_pkey" PRIMARY KEY (id);


--
-- Name: AssistantChat AssistantChat_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AssistantChat"
    ADD CONSTRAINT "AssistantChat_pkey" PRIMARY KEY (id);


--
-- Name: AuditLog AuditLog_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditLog"
    ADD CONSTRAINT "AuditLog_pkey" PRIMARY KEY (id);


--
-- Name: Block Block_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Block"
    ADD CONSTRAINT "Block_pkey" PRIMARY KEY (id);


--
-- Name: BusinessSupporter BusinessSupporter_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."BusinessSupporter"
    ADD CONSTRAINT "BusinessSupporter_pkey" PRIMARY KEY (id);


--
-- Name: Business Business_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Business"
    ADD CONSTRAINT "Business_pkey" PRIMARY KEY (id);


--
-- Name: CartItem CartItem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CartItem"
    ADD CONSTRAINT "CartItem_pkey" PRIMARY KEY (id);


--
-- Name: Category Category_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Category"
    ADD CONSTRAINT "Category_pkey" PRIMARY KEY (id);


--
-- Name: ConversationMember ConversationMember_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ConversationMember"
    ADD CONSTRAINT "ConversationMember_pkey" PRIMARY KEY (id);


--
-- Name: Conversation Conversation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Conversation"
    ADD CONSTRAINT "Conversation_pkey" PRIMARY KEY (id);


--
-- Name: Dispute Dispute_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Dispute"
    ADD CONSTRAINT "Dispute_pkey" PRIMARY KEY (id);


--
-- Name: EventRsvp EventRsvp_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."EventRsvp"
    ADD CONSTRAINT "EventRsvp_pkey" PRIMARY KEY (id);


--
-- Name: Event Event_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Event"
    ADD CONSTRAINT "Event_pkey" PRIMARY KEY (id);


--
-- Name: Favorite Favorite_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Favorite"
    ADD CONSTRAINT "Favorite_pkey" PRIMARY KEY (id);


--
-- Name: HazardSpot HazardSpot_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."HazardSpot"
    ADD CONSTRAINT "HazardSpot_pkey" PRIMARY KEY (id);


--
-- Name: LedgerEntry LedgerEntry_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LedgerEntry"
    ADD CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY (id);


--
-- Name: ListingMedia ListingMedia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ListingMedia"
    ADD CONSTRAINT "ListingMedia_pkey" PRIMARY KEY (id);


--
-- Name: Listing Listing_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Listing"
    ADD CONSTRAINT "Listing_pkey" PRIMARY KEY (id);


--
-- Name: Material Material_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Material"
    ADD CONSTRAINT "Material_pkey" PRIMARY KEY (id);


--
-- Name: Message Message_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Message"
    ADD CONSTRAINT "Message_pkey" PRIMARY KEY (id);


--
-- Name: NeedComment NeedComment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedComment"
    ADD CONSTRAINT "NeedComment_pkey" PRIMARY KEY (id);


--
-- Name: NeedMedia NeedMedia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedMedia"
    ADD CONSTRAINT "NeedMedia_pkey" PRIMARY KEY (id);


--
-- Name: NeedThread NeedThread_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedThread"
    ADD CONSTRAINT "NeedThread_pkey" PRIMARY KEY (id);


--
-- Name: Notification Notification_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Notification"
    ADD CONSTRAINT "Notification_pkey" PRIMARY KEY (id);


--
-- Name: OrderItem OrderItem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderItem"
    ADD CONSTRAINT "OrderItem_pkey" PRIMARY KEY (id);


--
-- Name: Order Order_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_pkey" PRIMARY KEY (id);


--
-- Name: Payment Payment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Payment"
    ADD CONSTRAINT "Payment_pkey" PRIMARY KEY (id);


--
-- Name: Payout Payout_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Payout"
    ADD CONSTRAINT "Payout_pkey" PRIMARY KEY (id);


--
-- Name: Promotion Promotion_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Promotion"
    ADD CONSTRAINT "Promotion_pkey" PRIMARY KEY (id);


--
-- Name: Refund Refund_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Refund"
    ADD CONSTRAINT "Refund_pkey" PRIMARY KEY (id);


--
-- Name: Report Report_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Report"
    ADD CONSTRAINT "Report_pkey" PRIMARY KEY (id);


--
-- Name: Review Review_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_pkey" PRIMARY KEY (id);


--
-- Name: SafeSpot SafeSpot_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."SafeSpot"
    ADD CONSTRAINT "SafeSpot_pkey" PRIMARY KEY (id);


--
-- Name: Sanction Sanction_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Sanction"
    ADD CONSTRAINT "Sanction_pkey" PRIMARY KEY (id);


--
-- Name: SellerProfile SellerProfile_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."SellerProfile"
    ADD CONSTRAINT "SellerProfile_pkey" PRIMARY KEY (id);


--
-- Name: Setting Setting_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Setting"
    ADD CONSTRAINT "Setting_pkey" PRIMARY KEY (key);


--
-- Name: TutorAvailability TutorAvailability_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TutorAvailability"
    ADD CONSTRAINT "TutorAvailability_pkey" PRIMARY KEY (id);


--
-- Name: TutorProfile TutorProfile_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TutorProfile"
    ADD CONSTRAINT "TutorProfile_pkey" PRIMARY KEY (id);


--
-- Name: TutoringSession TutoringSession_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TutoringSession"
    ADD CONSTRAINT "TutoringSession_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: Wallet Wallet_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Wallet"
    ADD CONSTRAINT "Wallet_pkey" PRIMARY KEY (id);


--
-- Name: WebhookEvent WebhookEvent_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."WebhookEvent"
    ADD CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: Appeal_sanctionId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Appeal_sanctionId_key" ON public."Appeal" USING btree ("sanctionId");


--
-- Name: AuditLog_action_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "AuditLog_action_createdAt_idx" ON public."AuditLog" USING btree (action, "createdAt");


--
-- Name: AuditLog_actorId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "AuditLog_actorId_createdAt_idx" ON public."AuditLog" USING btree ("actorId", "createdAt");


--
-- Name: Block_blockerId_blockedId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Block_blockerId_blockedId_key" ON public."Block" USING btree ("blockerId", "blockedId");


--
-- Name: BusinessSupporter_businessId_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "BusinessSupporter_businessId_userId_key" ON public."BusinessSupporter" USING btree ("businessId", "userId");


--
-- Name: Business_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Business_slug_key" ON public."Business" USING btree (slug);


--
-- Name: CartItem_userId_listingId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "CartItem_userId_listingId_key" ON public."CartItem" USING btree ("userId", "listingId");


--
-- Name: Category_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Category_name_key" ON public."Category" USING btree (name);


--
-- Name: Category_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Category_slug_key" ON public."Category" USING btree (slug);


--
-- Name: ConversationMember_conversationId_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ConversationMember_conversationId_userId_key" ON public."ConversationMember" USING btree ("conversationId", "userId");


--
-- Name: ConversationMember_userId_hidden_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "ConversationMember_userId_hidden_idx" ON public."ConversationMember" USING btree ("userId", hidden);


--
-- Name: Conversation_orderId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Conversation_orderId_key" ON public."Conversation" USING btree ("orderId");


--
-- Name: Conversation_updatedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Conversation_updatedAt_idx" ON public."Conversation" USING btree ("updatedAt");


--
-- Name: Dispute_orderId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Dispute_orderId_key" ON public."Dispute" USING btree ("orderId");


--
-- Name: EventRsvp_eventId_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "EventRsvp_eventId_userId_key" ON public."EventRsvp" USING btree ("eventId", "userId");


--
-- Name: Event_startsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Event_startsAt_idx" ON public."Event" USING btree ("startsAt");


--
-- Name: Event_status_startsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Event_status_startsAt_idx" ON public."Event" USING btree (status, "startsAt");


--
-- Name: Favorite_userId_listingId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Favorite_userId_listingId_key" ON public."Favorite" USING btree ("userId", "listingId");


--
-- Name: Listing_categoryId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Listing_categoryId_status_idx" ON public."Listing" USING btree ("categoryId", status);


--
-- Name: Listing_sellerId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Listing_sellerId_status_idx" ON public."Listing" USING btree ("sellerId", status);


--
-- Name: Listing_status_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Listing_status_createdAt_idx" ON public."Listing" USING btree (status, "createdAt");


--
-- Name: Message_conversationId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Message_conversationId_createdAt_idx" ON public."Message" USING btree ("conversationId", "createdAt");


--
-- Name: Message_senderId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Message_senderId_createdAt_idx" ON public."Message" USING btree ("senderId", "createdAt");


--
-- Name: Notification_userId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Notification_userId_createdAt_idx" ON public."Notification" USING btree ("userId", "createdAt");


--
-- Name: Notification_userId_isRead_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Notification_userId_isRead_idx" ON public."Notification" USING btree ("userId", "isRead");


--
-- Name: Order_buyerId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Order_buyerId_createdAt_idx" ON public."Order" USING btree ("buyerId", "createdAt");


--
-- Name: Order_orderNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Order_orderNumber_key" ON public."Order" USING btree ("orderNumber");


--
-- Name: Order_sellerId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Order_sellerId_createdAt_idx" ON public."Order" USING btree ("sellerId", "createdAt");


--
-- Name: Order_status_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Order_status_createdAt_idx" ON public."Order" USING btree (status, "createdAt");


--
-- Name: Promotion_ownerId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Promotion_ownerId_status_idx" ON public."Promotion" USING btree ("ownerId", status);


--
-- Name: Promotion_status_startsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Promotion_status_startsAt_idx" ON public."Promotion" USING btree (status, "startsAt");


--
-- Name: Review_orderId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Review_orderId_key" ON public."Review" USING btree ("orderId");


--
-- Name: Review_revieweeId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Review_revieweeId_createdAt_idx" ON public."Review" USING btree ("revieweeId", "createdAt");


--
-- Name: Review_reviewerId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Review_reviewerId_createdAt_idx" ON public."Review" USING btree ("reviewerId", "createdAt");


--
-- Name: SellerProfile_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "SellerProfile_userId_key" ON public."SellerProfile" USING btree ("userId");


--
-- Name: TutorProfile_status_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "TutorProfile_status_createdAt_idx" ON public."TutorProfile" USING btree (status, "createdAt");


--
-- Name: TutorProfile_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "TutorProfile_userId_key" ON public."TutorProfile" USING btree ("userId");


--
-- Name: User_emailVerificationToken_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_emailVerificationToken_key" ON public."User" USING btree ("emailVerificationToken");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: User_passwordResetToken_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_passwordResetToken_key" ON public."User" USING btree ("passwordResetToken");


--
-- Name: User_schoolIdNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_schoolIdNumber_key" ON public."User" USING btree ("schoolIdNumber");


--
-- Name: User_username_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_username_key" ON public."User" USING btree (username);


--
-- Name: Wallet_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Wallet_userId_key" ON public."Wallet" USING btree ("userId");


--
-- Name: WebhookEvent_eventId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "WebhookEvent_eventId_key" ON public."WebhookEvent" USING btree ("eventId");


--
-- Name: Appeal Appeal_sanctionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Appeal"
    ADD CONSTRAINT "Appeal_sanctionId_fkey" FOREIGN KEY ("sanctionId") REFERENCES public."Sanction"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Appeal Appeal_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Appeal"
    ADD CONSTRAINT "Appeal_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AssistantChat AssistantChat_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AssistantChat"
    ADD CONSTRAINT "AssistantChat_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AuditLog AuditLog_actorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditLog"
    ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Block Block_blockedId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Block"
    ADD CONSTRAINT "Block_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Block Block_blockerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Block"
    ADD CONSTRAINT "Block_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: BusinessSupporter BusinessSupporter_businessId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."BusinessSupporter"
    ADD CONSTRAINT "BusinessSupporter_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES public."Business"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: BusinessSupporter BusinessSupporter_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."BusinessSupporter"
    ADD CONSTRAINT "BusinessSupporter_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Business Business_ownerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Business"
    ADD CONSTRAINT "Business_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: CartItem CartItem_listingId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CartItem"
    ADD CONSTRAINT "CartItem_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES public."Listing"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: CartItem CartItem_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CartItem"
    ADD CONSTRAINT "CartItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ConversationMember ConversationMember_conversationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ConversationMember"
    ADD CONSTRAINT "ConversationMember_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES public."Conversation"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ConversationMember ConversationMember_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ConversationMember"
    ADD CONSTRAINT "ConversationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Conversation Conversation_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Conversation"
    ADD CONSTRAINT "Conversation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public."Order"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Dispute Dispute_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Dispute"
    ADD CONSTRAINT "Dispute_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public."Order"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: EventRsvp EventRsvp_eventId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."EventRsvp"
    ADD CONSTRAINT "EventRsvp_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES public."Event"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: EventRsvp EventRsvp_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."EventRsvp"
    ADD CONSTRAINT "EventRsvp_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Event Event_businessId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Event"
    ADD CONSTRAINT "Event_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES public."Business"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Event Event_organizerUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Event"
    ADD CONSTRAINT "Event_organizerUserId_fkey" FOREIGN KEY ("organizerUserId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Event Event_spotId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Event"
    ADD CONSTRAINT "Event_spotId_fkey" FOREIGN KEY ("spotId") REFERENCES public."SafeSpot"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Favorite Favorite_listingId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Favorite"
    ADD CONSTRAINT "Favorite_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES public."Listing"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Favorite Favorite_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Favorite"
    ADD CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: LedgerEntry LedgerEntry_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LedgerEntry"
    ADD CONSTRAINT "LedgerEntry_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public."Order"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: LedgerEntry LedgerEntry_walletId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LedgerEntry"
    ADD CONSTRAINT "LedgerEntry_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES public."Wallet"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: ListingMedia ListingMedia_listingId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ListingMedia"
    ADD CONSTRAINT "ListingMedia_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES public."Listing"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Listing Listing_businessId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Listing"
    ADD CONSTRAINT "Listing_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES public."Business"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Listing Listing_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Listing"
    ADD CONSTRAINT "Listing_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public."Category"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Listing Listing_sellerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Listing"
    ADD CONSTRAINT "Listing_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Material Material_ownerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Material"
    ADD CONSTRAINT "Material_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Message Message_conversationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Message"
    ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES public."Conversation"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Message Message_listingId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Message"
    ADD CONSTRAINT "Message_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES public."Listing"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Message Message_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Message"
    ADD CONSTRAINT "Message_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public."Order"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Message Message_replyToId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Message"
    ADD CONSTRAINT "Message_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES public."Message"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Message Message_senderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Message"
    ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: NeedComment NeedComment_authorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedComment"
    ADD CONSTRAINT "NeedComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: NeedComment NeedComment_listingId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedComment"
    ADD CONSTRAINT "NeedComment_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES public."Listing"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: NeedComment NeedComment_parentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedComment"
    ADD CONSTRAINT "NeedComment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES public."NeedComment"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: NeedComment NeedComment_threadId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedComment"
    ADD CONSTRAINT "NeedComment_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES public."NeedThread"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: NeedMedia NeedMedia_threadId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedMedia"
    ADD CONSTRAINT "NeedMedia_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES public."NeedThread"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: NeedThread NeedThread_authorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedThread"
    ADD CONSTRAINT "NeedThread_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: NeedThread NeedThread_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NeedThread"
    ADD CONSTRAINT "NeedThread_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public."Category"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Notification Notification_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Notification"
    ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: OrderItem OrderItem_listingId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderItem"
    ADD CONSTRAINT "OrderItem_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES public."Listing"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: OrderItem OrderItem_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderItem"
    ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public."Order"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Order Order_buyerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Order Order_meetupSpotId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_meetupSpotId_fkey" FOREIGN KEY ("meetupSpotId") REFERENCES public."SafeSpot"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Order Order_sellerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Payment Payment_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Payment"
    ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public."Order"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Payout Payout_sellerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Payout"
    ADD CONSTRAINT "Payout_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Promotion Promotion_ownerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Promotion"
    ADD CONSTRAINT "Promotion_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Refund Refund_paymentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Refund"
    ADD CONSTRAINT "Refund_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES public."Payment"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Report Report_reporterId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Report"
    ADD CONSTRAINT "Report_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Review Review_orderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES public."Order"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Review Review_revieweeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_revieweeId_fkey" FOREIGN KEY ("revieweeId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Review Review_reviewerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Sanction Sanction_reportId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Sanction"
    ADD CONSTRAINT "Sanction_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES public."Report"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Sanction Sanction_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Sanction"
    ADD CONSTRAINT "Sanction_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: SellerProfile SellerProfile_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."SellerProfile"
    ADD CONSTRAINT "SellerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TutorAvailability TutorAvailability_tutorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TutorAvailability"
    ADD CONSTRAINT "TutorAvailability_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES public."TutorProfile"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TutorProfile TutorProfile_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TutorProfile"
    ADD CONSTRAINT "TutorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TutoringSession TutoringSession_learnerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TutoringSession"
    ADD CONSTRAINT "TutoringSession_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TutoringSession TutoringSession_spotId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TutoringSession"
    ADD CONSTRAINT "TutoringSession_spotId_fkey" FOREIGN KEY ("spotId") REFERENCES public."SafeSpot"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: TutoringSession TutoringSession_tutorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TutoringSession"
    ADD CONSTRAINT "TutoringSession_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES public."TutorProfile"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Wallet Wallet_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Wallet"
    ADD CONSTRAINT "Wallet_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


