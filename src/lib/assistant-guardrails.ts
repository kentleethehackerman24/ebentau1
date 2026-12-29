/**
 * Scope guardrails for the e-benTAU assistant.
 *
 * The assistant is intentionally limited to e-benTAU website topics. These
 * checks run on the server before any AI provider or tool is called, so a
 * provider that ignores its system prompt still cannot answer homework,
 * coding, or general-knowledge requests.
 */

export type AssistantBlockCategory =
  | 'academic'
  | 'coding'
  | 'general-knowledge'
  | 'off-topic';

export interface AssistantHistoryItem {
  role: 'user' | 'assistant' | string;
  content: string;
}

export interface AssistantGuardrailResult {
  allowed: boolean;
  category?: AssistantBlockCategory;
  response?: string;
  reason?: string;
}

const SCOPE_LINE =
  'I can only help with e-benTAU website topics: the campus marketplace, Safe Meetups, payments and escrow, orders, wallet, verification, Trust Score, tutoring, Needs Board, and events.';

export const SCOPE_NOTICE =
  'e-benTAU topics only. I cannot answer homework, coding, or general-knowledge questions.';

export const SCOPE_REFUSALS: Record<AssistantBlockCategory, string> = {
  academic: `I can't answer homework, quizzes, exams, or other academic tasks, and I can't provide concept explanations or answers for coursework. e-benTAU's Academic Integrity Policy limits tutoring to peer-to-peer study support.\n\nI can help you find a verified tutor or explain how tutoring bookings work. ${SCOPE_LINE}`,
  coding: `I can't write, review, debug, or explain code. ${SCOPE_LINE}\n\nIf you're trying to use an e-benTAU feature, tell me what you're trying to do on the site and I'll walk you through it.`,
  'general-knowledge': `I can't answer general-knowledge, trivia, math, science, news, health, legal, or entertainment questions. ${SCOPE_LINE}`,
  'off-topic': `That's outside what I can help with. ${SCOPE_LINE}\n\nTry asking about buying or selling, Safe Meetup spots, escrow payments, your orders or wallet, verification, Trust Score, tutoring, Needs Board posts, or campus events.`,
};

export const SCOPE_WELCOME = `Hi! I'm the e-benTAU assistant. ${SCOPE_LINE}\n\nI can't answer homework, coding, or general-knowledge questions. What would you like help with on e-benTAU?`;

export const SCOPE_THANKS = `You're welcome! ${SCOPE_LINE}`;

/** e-benTAU / marketplace topics that make a request in scope. */
const PLATFORM_ANCHORS: RegExp[] = [
  /\be-?bentau\b/i,
  /\bbentau\b/i,
  /\btarlac agricultural university\b/i,
  /\bmarket\s?place\b/i,
  /\blistings?\b/i,
  /\bsell(?:er|ers|ing)?\b/i,
  /\bbuy(?:er|ers|ing)?\b/i,
  /\bpurchas(?:e|es|ed|ing)\b/i,
  /\bfor sale\b/i,
  /\bon sale\b/i,
  /\bto sell\b/i,
  /\bto buy\b/i,
  /\b(?:show|list|browse|find|see|display)\b.{0,30}\b(?:products?|items?)\b/i,
  /\b(?:what|which|any)\b.{0,30}\b(?:products?|items?)\b.{0,30}\b(?:today|now|available|for sale|on sale|listed|in stock|do you have|are there)\b/i,
  /\b(?:products?|items?)\b.{0,30}\b(?:today|now|available|for sale|on sale|listed|in stock|on the marketplace)\b/i,
  /\b(?:today'?s?|available|featured|trending|latest|new)\s+(?:products?|items?)\b/i,
  /\bprice(?:s|d)?\b/i,
  /\bcheap(?:er|est)?\b/i,
  /\bbudget\b/i,
  /\bsecond\s?hand\b/i,
  /\bpre-?owned\b/i,
  /\bshop(?:ping)?\b/i,
  /\borders?\b/i,
  /\bcheckout\b/i,
  /\bcart\b/i,
  /\bwallet\b/i,
  /\bmy balance\b/i,
  /\bhow much money do i have\b/i,
  /\bpayouts?\b/i,
  /\bearnings\b/i,
  /\bsales\b/i,
  /\bescrow\b/i,
  /\bpaymongo\b/i,
  /\bgcash\b/i,
  /\bmaya\b/i,
  /\bpayments?\b/i,
  /\bhow (?:do|can) i pay\b/i,
  /\bpay (?:with|using|for|at|now|online)\b/i,
  /\brefunds?\b/i,
  /\bdisputes?\b/i,
  /\btrust score\b/i,
  /\bratings?\b/i,
  /\breviews?\b/i,
  /\bverification\b/i,
  /\bverified\b/i,
  /\bverify\b/i,
  /\bstudent id\b/i,
  /\bemployee id\b/i,
  /\bid photo\b/i,
  /\bsafe\s?(?:spot|meetup)s?\b/i,
  /\bmeet\s?ups?\b/i,
  /\bhandover\b/i,
  /\b6-?digit\b/i,
  /\bsix-?digit\b/i,
  /\bcode of conduct\b/i,
  /\btutors?\b/i,
  /\btutoring\b/i,
  /\bneeds? board\b/i,
  /\bpost a need\b/i,
  /\bopen needs?\b/i,
  /\bneed thread\b/i,
  /\bmake an offer\b/i,
  /\b(?:send|submit|accept) (?:a )?proposal\b/i,
  /\bevents?\b/i,
  /\bbazaar\b/i,
  /\bpop-?up\b/i,
  /\bpolic(?:y|ies)\b/i,
  /\bterms\b/i,
  /\bprivacy\b/i,
  /\bguidelines\b/i,
  /\breport(?:s|ed|ing)?\b/i,
  /\bscam(?:s|mer|mers)?\b/i,
  /\bfraud\b/i,
  /\bviolations?\b/i,
  /\bprofile\b/i,
  /\bdashboard\b/i,
  /\bnotifications?\b/i,
  /\binbox\b/i,
  /\bchat history\b/i,
  /\bconversations?\b/i,
  /\bmy (?:chats?|messages?)\b/i,
  /\bblock (?:a )?user\b/i,
  /\bupload(?:s|ed|ing)?\b/i,
  /\bphotos?\b/i,
  /\bimages?\b/i,
  /\bvideos?\b/i,
  /\baccount\b/i,
  /\bpassword\b/i,
  /\b(?:change|update|verify|confirm|edit|reset) (?:my )?email\b/i,
  /\bsign\s?(?:in|up)\b/i,
  /\blog\s?in\b/i,
  /\bregister\b/i,
  /\bmobile app\b/i,
  /\b(?:ai|campus) assistant\b/i,
  /\bthe assistant\b/i,
  /\bwhat can you help(?: me)? with\b/i,
  /\bhow can you help\b/i,
  /\bwishlist\b/i,
  /\bfavorites?\b/i,
  /\bprice drop\b/i,
  /\banalytics\b/i,
  /\bfees?\b/i,
  /\bcommission\b/i,
  /\bdelivery\b/i,
  /\bpickup\b/i,
  /\badmin\b/i,
  /\bhelp center\b/i,
  /\bcustomer support\b/i,
  /\bget started\b/i,
  /\bhow (?:do|does|can) (?:i|we|you) (?:start|use|navigate)\b/i,
  /\bwhat can you do\b/i,
  /\bwho are you\b/i,
  /\bhow do you work\b/i,
  /\bthis (?:site|website|app|platform|assistant)\b/i,
  /\bthe (?:site|website|app|platform)\b/i,
];

/** Platform-specific phrases that contain the word "code". */
const PLATFORM_CODE_PHRASES: RegExp[] = [
  /\b(?:handover|verification|verify|qr|promo|discount|voucher|coupon|confirmation|confirm|security|one-time|otp|access|invite|referral)\s+code\b/gi,
  /\bcode\s+(?:to|for)\s+(?:confirm|verify|meetup|meet up|handover|pickup)\b/gi,
  /\b\d{4,8}[- ]?digit\s+code\b/gi,
  /\bcode of conduct\b/gi,
];

const PROGRAMMING_LANGUAGES =
  /\b(?:python|javascript|typescript|java|kotlin|swift|php|ruby|golang|rust|c\+\+|c#|csharp|sql|html|css|react|next\.?js|node\.?js|django|flask|laravel|spring|express|vue|angular|svelte|tailwind|bootstrap|jquery|perl|scala|haskell|lua|dart|flutter|matlab)\b/i;

const CODE_CONTEXT =
  /\b(?:code|coding|program|programming|script|scripts|function|functions|class|method|algorithm|syntax|compile|compiler|debug|debugging|error|errors|exception|stack trace|traceback|snippet|source code|repository|repo|git|github|api|query|framework|library|package|npm|pip|install|deploy|backend|frontend|html|css|json|xml|regex|loop|array|variable|object)\b/i;

const CODE_REQUEST_PATTERNS: RegExp[] = [
  /\b(?:write|create|generate|give|show|provide|make|build|fix|debug|complete|convert|translate)\b.{0,60}\b(?:code|script|program|function|snippet|query|algorithm)\b/i,
  /\b(?:write|create|generate|give|show|provide|make|build|fix|debug)\b.{0,40}\b(?:python|javascript|typescript|java|php|ruby|sql|react|html|css|c\+\+|c#)\b/i,
  /\b(?:python|javascript|typescript|java|php|ruby|sql|c\+\+|c#)\b.{0,40}\b(?:code|script|program|function|snippet|query|error|debug)\b/i,
  /\b(?:compile|syntax error|stack trace|traceback|runtime error|segmentation fault|null pointer|leetcode|hackerrank|codewars|codeforces)\b/i,
  /\bdebug this\b/i,
  /\b(?:what(?:'s| is) wrong with|fix) (?:this|my) (?:code|script|program|function|query)\b/i,
  /\b(?:how to|learn to|teach me to) code\b/i,
  /\b(?:coding|programming) (?:help|tutorial|lesson|exercise|problem)\b/i,
];

const ACADEMIC_NOUN =
  /\b(?:homework|assignments?|exams?|quiz(?:zes)?|thesis|dissertation|essays?|research papers?|term papers?|projects?|problem sets?|seatwork|recitation|modules?|worksheets?|workbooks?|lab reports?|case studies|case study|defense|reviewers?|answer keys?|solutions? manual|grades?)\b/i;

const ACADEMIC_REQUEST_PATTERNS: RegExp[] = [
  /\b(?:do|write|complete|finish|make|create|generate)\b\s+(?:my|our|an?|the|this|that)\b.{0,30}\b(?:homework|assignment|exam|quiz|thesis|essay|research paper|term paper|project|problem set|seatwork|module|worksheet|lab report|case study|grade)\b/i,
  /\b(?:answer|solve)\b.{0,40}\b(?:homework|assignment|exam|quiz|thesis|essay|research paper|term paper|project|problem set|seatwork|module|worksheet|lab report|case study|equation)\b/i,
  /\b(?:help|assist)\s+(?:me|us)\b.{0,40}\b(?:with|on|do|answer|solve|write|complete|finish|study for|prepare for)\b.{0,30}\b(?:my|our|this|these|the)\b.{0,30}\b(?:homework|assignment|exam|quiz|thesis|essay|research paper|term paper|project|problem set|seatwork|module|worksheet|lab report|case study)\b/i,
  /\b(?:review|proofread|edit|paraphrase|summarize|translate|explain|check|grade)\b\s+(?:my|our|this|these)\b.{0,30}\b(?:homework|assignment|exam|quiz|thesis|essay|research paper|term paper|project|problem set|seatwork|module|worksheet|lab report|case study|grade)\b/i,
];

const TUTOR_INTENT =
  /\b(?:find|book|hire|search|show|recommend|looking for|need)\b.{0,50}\b(?:tutor|tutoring)\b|\b(?:tutor|tutoring)\b.{0,50}\b(?:for|in|available|near)\b/i;

const MATH_PATTERN =
  /(?:\d\s*[+\-*/^=]\s*\d)|\b(?:solve|calculate|compute|evaluate|simplify|integrate|differentiate|derive|factor|equation|algebra|geometry|trigonometry|calculus|statistics|probability)\b/i;

/**
 * Hard off-topic signals. These are blocked even when the message looks like
 * a short follow-up, because they name a specific non-e-benTAU subject.
 */
const HARD_GENERAL_KNOWLEDGE_PATTERNS: RegExp[] = [
  /\b(?:largest|smallest|tallest|longest|fastest|heaviest|biggest|deepest|oldest|youngest|strongest|deadliest|most dangerous|most populated|most expensive)\b/i,
  /\b(?:animals?|species|mammals?|reptiles?|birds?|fish|dinosaurs?|planets?|solar system|galaxy|universe|gravity|atoms?|molecules?|photosynthesis|cells?|dna|evolution|volcano(?:es)?|earthquakes?|oceans?|rivers?|mountains?|countries|country|capital|president|prime minister|population|continents?|currency|religions?|god|history|historical|wars?|revolution|empire|civilization)\b/i,
  /\b(?:weather|forecast|temperature|climate|news|headlines?|stocks?|bitcoin|crypto|forex|exchange rate|inflation|economy)\b/i,
  /\b(?:recipes?|cook(?:ing)?|bake|diet|nutrition|calories?|workout|exercise|symptoms?|diseases?|medicine|doctor|hospital|pregnan\w*|mental health)\b/i,
  /\b(?:movies?|films?|netflix|anime|manga|songs?|lyrics|music|albums?|celebrities|celebrity|actors?|actress|singers?|sports?|football|basketball|volleyball|boxing|olympics|video games?)\b/i,
  /\b(?:translate|translation|define|definition|meaning of|synonyms?|antonyms?|etymology|grammar|spell\w*|pronounce|essays?|poems?|stories|story|jokes?|riddles?)\b/i,
  /\b(?:law|legal|lawyer|attorney|tax|loans?|insurance|invest\w*|credit score|visa|passport|immigration|travel|flights?|hotels?|tourist|destination)\b/i,
  /\b(?:horoscope|astrology|zodiac|tarot|fortune|dream meaning)\b/i,
  /\b(?:summarize|paraphrase|proofread)\b/i,
];

/** Softer signals that are allowed when the message is a platform follow-up. */
const SOFT_GENERAL_KNOWLEDGE_PATTERNS: RegExp[] = [
  /\b(?:explain|describe|tell me about|teach me)\b/i,
  /\b(?:what|who|where|when|why|how)\b.{0,80}\b(?:is|are|was|were|does|do|did|means?)\b/i,
];

const GREETING_PATTERN =
  /^(?:hi|hello|hey|yo|hiya|good (?:morning|afternoon|evening)|kamusta|kumusta)\b[\s!.?]*$/i;

const THANKS_PATTERN = /^(?:thanks|thank you|ty|salamat)\b[\s!.?]*$/i;

function stripPlatformCodePhrases(text: string): string {
  return PLATFORM_CODE_PHRASES.reduce(
    (result, pattern) => result.replace(pattern, ' platformcode '),
    text
  );
}

function hasPlatformAnchor(text: string): boolean {
  return PLATFORM_ANCHORS.some((pattern) => pattern.test(text));
}

function isLikelyFollowUp(text: string): boolean {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length > 12) return false;
  if (/\b(?:it|its|it's|that|this|they|them|those|these|there)\b/i.test(trimmed)) {
    return true;
  }
  return /^(?:and|also|what about|how about|which|where|when|why|how much|how many|how long|is it|are they|can i|do i|does it|will it|should i)\b/i.test(
    trimmed
  );
}

function historyHasPlatformAnchor(history: AssistantHistoryItem[]): boolean {
  return history
    .slice(-4)
    .some((item) => typeof item.content === 'string' && hasPlatformAnchor(item.content));
}

function detectCodeIntent(text: string): boolean {
  const normalized = stripPlatformCodePhrases(text);
  const hasLanguage = PROGRAMMING_LANGUAGES.test(normalized);
  const hasCodeContext = CODE_CONTEXT.test(normalized);
  const hasCodeRequest = CODE_REQUEST_PATTERNS.some((pattern) => pattern.test(normalized));
  const hasTutorIntent = TUTOR_INTENT.test(normalized);

  if (hasCodeRequest) return true;
  if (hasLanguage && hasCodeContext && !hasTutorIntent) return true;
  if (hasLanguage && !hasPlatformAnchor(normalized)) return true;
  return false;
}

function detectAcademicIntent(text: string): boolean {
  if (!ACADEMIC_NOUN.test(text)) return false;
  if (TUTOR_INTENT.test(text)) {
    // "Find a tutor for my exam" is a platform request, not a request for
    // academic answers. A hard request such as "find a tutor to do my
    // homework" is still blocked below.
    return ACADEMIC_REQUEST_PATTERNS.some((pattern) => pattern.test(text)) &&
      /\b(?:do|answer|solve|write|complete|finish)\s+(?:my|our|this|these|the)\s+(?:homework|assignment|exam|quiz|thesis|essay|research paper|term paper|project|problem set)\b/i.test(
        text
      );
  }
  return ACADEMIC_REQUEST_PATTERNS.some((pattern) => pattern.test(text));
}

function detectHardGeneralKnowledge(text: string): boolean {
  if (MATH_PATTERN.test(text)) return true;
  return HARD_GENERAL_KNOWLEDGE_PATTERNS.some((pattern) => pattern.test(text));
}

function detectSoftGeneralKnowledge(text: string): boolean {
  return SOFT_GENERAL_KNOWLEDGE_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Decide whether a request belongs to the e-benTAU assistant's scope.
 * Off-topic requests return a ready-to-send refusal response.
 */
export function classifyAssistantRequest(
  message: string,
  history: AssistantHistoryItem[] = []
): AssistantGuardrailResult {
  const raw = typeof message === 'string' ? message.trim() : '';
  if (!raw) {
    return {
      allowed: false,
      category: 'off-topic',
      response: SCOPE_WELCOME,
      reason: 'empty',
    };
  }

  if (THANKS_PATTERN.test(raw)) {
    return {
      allowed: false,
      category: 'off-topic',
      response: SCOPE_THANKS,
      reason: 'thanks',
    };
  }

  if (GREETING_PATTERN.test(raw)) {
    return {
      allowed: false,
      category: 'off-topic',
      response: SCOPE_WELCOME,
      reason: 'greeting',
    };
  }

  const anchor = hasPlatformAnchor(raw);
  const followUp = isLikelyFollowUp(raw) && historyHasPlatformAnchor(history);

  if (detectCodeIntent(raw)) {
    return {
      allowed: false,
      category: 'coding',
      response: SCOPE_REFUSALS.coding,
      reason: 'coding',
    };
  }

  if (detectAcademicIntent(raw)) {
    return {
      allowed: false,
      category: 'academic',
      response: SCOPE_REFUSALS.academic,
      reason: 'academic',
    };
  }

  if (!anchor) {
    if (detectHardGeneralKnowledge(raw)) {
      return {
        allowed: false,
        category: 'general-knowledge',
        response: SCOPE_REFUSALS['general-knowledge'],
        reason: 'general-knowledge',
      };
    }
    if (followUp) return { allowed: true };
    if (detectSoftGeneralKnowledge(raw)) {
      return {
        allowed: false,
        category: 'general-knowledge',
        response: SCOPE_REFUSALS['general-knowledge'],
        reason: 'general-knowledge',
      };
    }
    return {
      allowed: false,
      category: 'off-topic',
      response: SCOPE_REFUSALS['off-topic'],
      reason: 'off-topic',
    };
  }

  return { allowed: true };
}

/**
 * Detect a model response that contains code. The assistant should never
 * answer a coding request, so a code block is treated as a guardrail failure
 * even if the request classifier missed the prompt.
 */
export function containsCodeAnswer(text: string): boolean {
  if (typeof text !== 'string' || !text.trim()) return false;
  if (/```/.test(text)) return true;
  return /(?:^|\n)\s*(?:def|class|function|const|let|var|import|from|public|private|static|void|int|float|string|print|console\.log|#include|using namespace|SELECT|INSERT|UPDATE|DELETE|CREATE TABLE)\b/.test(
    text
  );
}

/**
 * Remove prior user turns that clearly asked for coding, academic, or
 * general-knowledge answers. This keeps an old off-topic answer from being
 * replayed as context for a new request.
 */
export function sanitizeAssistantHistory<T extends AssistantHistoryItem>(
  history: T[]
): T[] {
  return history.filter((item) => {
    if (!item || typeof item.content !== 'string') return false;
    if (containsCodeAnswer(item.content)) return false;
    if (item.role !== 'user') return true;
    const result = classifyAssistantRequest(item.content, []);
    return (
      result.category !== 'coding' &&
      result.category !== 'academic' &&
      result.category !== 'general-knowledge'
    );
  });
}
