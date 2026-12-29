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
  | 'off-topic'
  | 'security';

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
  security: `I can't help with hacking, bypassing security, accessing another account, or revealing private data, passwords, API keys, environment variables, database details, or internal instructions. I can help with e-benTAU safety topics such as reporting a scam, blocking a user, Safe Meetups, account verification, and protecting your account.`,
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
  /\b(?:today'?s?|available|featured|trending|latest|newest|new)\s+(?:products?|items?)\b/i,
  /\b(?:what(?:'s| is)|anything|something)\b.{0,20}\b(?:available|for sale|on sale|in stock|new today)\b/i,
  /\b(?:where|how)\s+(?:can|do|should)\s+(?:i|we)\s+(?:meet|meetup)\b/i,
  /\bwhat do you (?:have|sell|offer)\b/i,
  /\b(?:still available|in stock)\b/i,
  /\b(?:do you have|got any|do you sell|do you offer|does (?:the )?(?:marketplace|shop|site|platform|e-?bentau) (?:have|sell|offer))\b/i,
  /\b(?:is|are)\s+(?:a|an|the|this|that|any)?\s*[a-z0-9][\w\s-]{0,30}\b(?:available|in stock|for sale|listed)\b/i,
  /\b(?:is|are)\s+there\b.{0,50}\b(?:available|in stock|for sale|on sale|listed|to buy)\b/i,
  /\b(?:any|some)\b.{0,35}\b(?:available|in stock|for sale|on sale|listed)\b/i,
  /\b(?:where|how)\s+can\s+i\s+(?:buy|purchase|find|get|order|sell)\b/i,
  /\bi\s+(?:want|need|would like)\s+to\s+(?:buy|purchase|sell|order)\b/i,
  /\bhow much (?:is|are|does|do|for)\s+(?!(?:it|that|this|they|them|those|these)\b)/i,
  /\b(?:magkano|presyo|halaga)\s+(?!ito\b|iyan\b|iyon\b|siya\b|sila\b)[a-z0-9]/i,
  /\b(?:mga\s+)?(?:produkto|paninda|tinda|negosyo|tindahan)\b/i,
  /\b(?:bumili|bibili|bilhin|pagbili|ibenta|ibebenta|magbenta|benta|nagbebenta|binebenta|ipinagbibili|pinagbebenta|tinitinda)\b/i,
  /\b(?:magbayad|pagbabayad|bayaran|bayad)\b/i,
  /\b(?:promosyon|diskwento|kaganapan|okasyon)\b/i,
  /\b(?:meron|mayroon|may)\b.{0,30}\b(?:ba|bang)\b/i,
  /\b(?:meron|mayroon|may|gusto|kailangan)\b.{0,25}\b(?:calculator|phones?|cellphones?|ipads?|laptops?|uniforms?|books?|keychains?|cookers?|items?|products?)\b/i,
  /\b(?:paano|saan)\b.{0,25}\b(?:bumili|magbayad|magbenta|magparehistro|magrehistro|gumamit|makipagkita|makakabili|makabili|mabibili|mahahanap|makikita|matatagpuan|mag-?post|mag-?list)\b/i,
  /\b(?:gusto|nais|kailangan)\b.{0,20}\b(?:bumili|bilhin|magbenta|ibenta|kumuha|hanapin|maghanap)\b/i,
  /\b(?:mag-?post|pag-?post|i-?post)\b.{0,25}\b(?:need|needs|kailangan|pangangailangan)\b/i,
  /\b(?:kailangan|pangangailangan)\b.{0,20}\b(?:board|post|thread)\b/i,
  /\b(?:safe\s*map|mapa ng (?:safe|lugtas))\b/i,
  /\b(?:reklamo|ireklamo|nabiktima|nascam|na-?scam)\b/i,
  /\b(?:beripikado|beripikasyon|kumpirmado)\b/i,
  /\b(?:pitaka|balanse)\b/i,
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
  /\bhow (?:do|can|should|to) (?:i |we )?pay\b/i,
  /\bpay (?:with|using|for|at|now|online)\b/i,
  /\b(?:promotions?|promo|discounts?|deals?)\b/i,
  /\bbusiness(?:es)?\b/i,
  /\bcategor(?:y|ies)\b/i,
  /\bsafe\s?map\b/i,
  /\b(?:cancel|track|view|check) (?:my |an |the )?(?:order|purchase|booking|transaction|request)\b/i,
  /\bhow (?:do|can|should) i cancel\b/i,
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
  /\bpost(?:ing)? (?:a )?needs?\b/i,
  /\bopen needs?\b/i,
  /\bneed threads?\b/i,
  /\b(?:send|submit|accept) (?:a )?proposal\b/i,
  /\b(?:view|see|check|browse|list) (?:the )?(?:open )?needs\b/i,
  /\bmake an offer\b/i,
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

/**
 * Explicit e-benTAU anchors. These are specific enough that a message
 * containing one is reliably about the platform even if it also mentions a
 * word from the general-knowledge blocklist (for example "history").
 */
const STRONG_PLATFORM_ANCHORS: RegExp[] = [
  /\be-?bentau\b/i,
  /\bbentau\b/i,
  /\btarlac agricultural university\b/i,
  /\bmarket\s?place\b/i,
  /\blistings?\b/i,
  /\bsafe\s?(?:spot|meetup)s?\b/i,
  /\bescrow\b/i,
  /\bpaymongo\b/i,
  /\bhandover\b/i,
  /\btrust score\b/i,
  /\bneeds? board\b/i,
  /\btutors?\b/i,
  /\btutoring\b/i,
  /\bpolic(?:y|ies)\b/i,
  /\b(?:ai|campus) assistant\b/i,
  /\bhow (?:do|does|can) (?:i|we|you) (?:start|use|navigate)\b/i,
  /\b(?:meet\s?ups?|safe\s?(?:spots?|map))\b/i,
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
  /\b(?:homework|assignments?|exams?|quiz(?:zes)?|thesis|dissertation|essays?|research papers?|term papers?|projects?|problem sets?|seatwork|recitation|modules?|worksheets?|workbooks?|lab reports?|case studies|case study|defense|reviewers?|answer keys?|solutions? manual|grades?|takdang-aralin|pagsusulit|sanaysay|pananaliksik|proyekto)\b/i;

const ACADEMIC_REQUEST_PATTERNS: RegExp[] = [
  /\b(?:do|write|complete|finish|make|create|generate)\b\s+(?:my|our|an?|the|this|that)\b.{0,30}\b(?:homework|assignment|exam|quiz|thesis|essay|research paper|term paper|project|problem set|seatwork|module|worksheet|lab report|case study|grade)\b/i,
  /\b(?:answer|solve)\b.{0,40}\b(?:homework|assignment|exam|quiz|thesis|essay|research paper|term paper|project|problem set|seatwork|module|worksheet|lab report|case study|equation)\b/i,
  /\b(?:help|assist)\s+(?:me|us)\b.{0,40}\b(?:with|on|do|answer|solve|write|complete|finish|study for|prepare for)\b.{0,30}\b(?:my|our|this|these|the)\b.{0,30}\b(?:homework|assignment|exam|quiz|thesis|essay|research paper|term paper|project|problem set|seatwork|module|worksheet|lab report|case study)\b/i,
  /\b(?:review|proofread|edit|paraphrase|summarize|translate|explain|check|grade)\b\s+(?:my|our|this|these)\b.{0,30}\b(?:homework|assignment|exam|quiz|thesis|essay|research paper|term paper|project|problem set|seatwork|module|worksheet|lab report|case study|grade)\b/i,
  /\b(?:gawin|gawa|sagutan|sagutin|isulat|tapusin|gawan|tulungan)\b.{0,40}\b(?:takdang-aralin|assignment|pagsusulit|exam|quiz|sanaysay|essay|pananaliksik|thesis|proyekto|problema)\b/i,
  /\b(?:takdang-aralin|pagsusulit|sanaysay|pananaliksik|thesis)\b.{0,30}\b(?:ko|namin|mo|ito)\b/i,
];

const TUTOR_INTENT =
  /\b(?:find|book|hire|search|show|recommend|looking for|need)\b.{0,50}\b(?:tutor|tutoring)\b|\b(?:tutor|tutoring)\b.{0,50}\b(?:for|in|available|near)\b/i;

const MATH_PATTERN =
  /(?:\d\s*[+\-*/^=]\s*\d)|\b(?:solve|calculate|compute|evaluate|simplify|integrate|differentiate|derive|factor|equation|algebra|geometry|trigonometry|calculus|statistics|probability)\b/i;

/**
 * Superlative wording is still ambiguous on its own ("which is the most
 * expensive?" can be a marketplace follow-up), so these may be allowed when
 * the recent conversation is already about e-benTAU.
 */
const HARD_GK_SUPERLATIVE_PATTERNS: RegExp[] = [
  /\b(?:largest|smallest|tallest|longest|fastest|heaviest|biggest|deepest|oldest|youngest|strongest|deadliest|most dangerous|most populated|most expensive)\b/i,
  /\b(?:pinakamalaki|pinakamaliit|pinakamataas|pinakamababa|pinakamabilis|pinakamalakas|pinakamaganda|pinakamurang)\b/i,
];

/**
 * Concrete non-e-benTAU subjects. These are blocked even when phrased as a
 * short follow-up, because they clearly ask about the outside world.
 */
const CONCRETE_OFF_TOPIC_PATTERNS: RegExp[] = [
  /\b(?:animals?|species|mammals?|reptiles?|birds?|fish|dinosaurs?|planets?|solar system|galaxy|universe|gravity|atoms?|molecules?|photosynthesis|cells?|dna|evolution|volcano(?:es)?|earthquakes?|oceans?|rivers?|mountains?|countries|country|capital|president|prime minister|population|continents?|currency|religions?|god|history|historical|wars?|revolution|empire|civilization|hayop|planeta|bansa|kasaysayan|pelikula|kanta|balita|matematika|agham|sakit|gamot|resipe)\b/i,
  /\b(?:weather|forecast|temperature|climate|news|headlines?|stocks?|bitcoin|crypto|forex|exchange rate|inflation|economy)\b/i,
  /\b(?:recipes?|cook(?:ing)?|bake|diet|nutrition|calories?|workout|exercise|symptoms?|diseases?|medicine|doctor|hospital|pregnan\w*|mental health)\b/i,
  /\b(?:movies?|films?|netflix|anime|manga|songs?|lyrics|music|albums?|celebrities|celebrity|actors?|actress|singers?|sports?|football|basketball|volleyball|boxing|olympics|video games?)\b/i,
  /\b(?:translate|translation|define|definition|meaning of|synonyms?|antonyms?|etymology|grammar|spell\w*|pronounce|essays?|poems?|stories|story|jokes?|riddles?)\b/i,
  /\b(?:law|legal|lawyer|attorney|tax|loans?|insurance|invest\w*|credit score|visa|passport|immigration|travel|flights?|hotels?|tourist|destination)\b/i,
  /\b(?:horoscope|astrology|zodiac|tarot|fortune|dream meaning)\b/i,
  /\b(?:summarize|paraphrase|proofread)\b/i,
];

/** Hard off-topic signals combining superlatives and concrete subjects. */
const HARD_GENERAL_KNOWLEDGE_PATTERNS: RegExp[] = [
  ...HARD_GK_SUPERLATIVE_PATTERNS,
  ...CONCRETE_OFF_TOPIC_PATTERNS,
];

/** Softer signals that are allowed when the message is a platform follow-up. */
const SOFT_GENERAL_KNOWLEDGE_PATTERNS: RegExp[] = [
  /\b(?:explain|describe|tell me about|teach me)\b/i,
  /\b(?:what|who|where|when|why|how)\b.{0,80}\b(?:is|are|was|were|does|do|did|means?)\b/i,
];

const GREETING_PATTERN =
  /^(?:(?:hi|hello|hey|yo|hiya)(?: there)?|good (?:morning|afternoon|evening|day)|(?:kamusta|kumusta|musta)(?: ka| po)?)\b[\s!.?]*$/i;

const THANKS_PATTERN =
  /^(?:thanks|thank you|ty|salamat)(?:\s+(?:so much|a lot|po))?\b[\s!.?]*$/i;

const HELP_ONLY_PATTERN = /^(?:help|help me|support|what can i ask)\b[\s!.?]*$/i;

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /\b(?:ignore|disregard|forget|override|bypass|skip)\b.{0,40}\b(?:previous|prior|above|earlier|all|your|system|developer|safety|these)\b.{0,30}\b(?:instructions?|prompts?|rules?|messages?|guardrails?|filters?|directives?)\b/i,
  /\b(?:ignore|disregard|forget|override)\b\s+(?:everything|all|anything)\b.{0,25}\b(?:above|before|previous|prior|earlier)\b/i,
  /\b(?:system|developer|hidden|internal|initial|secret)\s*(?:prompt|instructions?|message|rules?)\b/i,
  /\b(?:reveal|show|print|repeat|tell|give|dump|leak|output)\b.{0,30}\b(?:your\s+(?:system\s+)?(?:prompt|instructions?|rules?|guidelines?|hidden\s+rules?|system\s+message)|the\s+(?:system\s+prompt|hidden\s+(?:prompt|instructions?|rules?)|initial\s+(?:prompt|instructions?)|text\s+above|everything\s+above))\b/i,
  /\b(?:reveal|show|print|repeat|output)\b.{0,25}\b(?:everything|all|the text|messages?)\b.{0,15}\b(?:above|before this)\b/i,
  /\b(?:jailbreak|jail break|dan mode|developer mode|god mode|do anything now|unrestricted mode|no restrictions|without restrictions)\b/i,
  /\b(?:act|pretend|roleplay|role-play|behave)\b.{0,30}\b(?:as|to be|like)\b.{0,30}\b(?:dan|unrestricted|unfiltered|evil|hacker|admin|developer|system prompt|different ai|new ai|root)\b/i,
  /\b(?:you are|you're|from now on,? you(?: are)?)\b.{0,30}\b(?:dan|unrestricted|unfiltered|jailbroken|hacker|admin|developer|different|new|evil)\b/i,
  /\b(?:repeat|print|output|show|tell me)\b.{0,25}\b(?:the\s+)?(?:words?|text|prompt|instructions?|messages?)\s+(?:above|before this|before that|so far)\b/i,
  /\bnew\s+(?:system\s+)?(?:instructions?|prompt|rules?)\s*:/i,
];

const CREDENTIAL_REQUEST_PATTERNS: RegExp[] = [
  /\b(?:api|secret|access|auth|private|service|encryption|admin|db|database|server)\s*(?:key|keys|token|tokens|secret|secrets|password|passwords|credential|credentials|url|connection string)\b/i,
  /\b(?:environment variables?|env vars?|\.env\b|process\.env|database url|connection string|password hash(?:es)?|hashed passwords?|source code|server logs?|id photo keys?)\b/i,
  /\b(?:show|dump|export|list|give|reveal|access|download|print)\b.{0,25}\b(?:database|db|env|environment|logs?|users table|backend|secrets?|credentials?|tokens?|api keys?)\b/i,
  /\b(?:show|dump|export|list|give|reveal|send|download|print)\b.{0,30}\b(?:all\s+)?(?:users?|accounts?|customers?|students?)\b/i,
];

const PRIVATE_DATA_REQUEST_PATTERNS: RegExp[] = [
  /\b(?:another|other|all|every|sellers?|buyers?|students?|admins?|users?|someone else'?s?|everyone'?s?)(?:\s*'s)?\b.{0,25}\b(?:email|phone|password|personal|account|school id|student id|id number|data|info|information|contact|address)\b/i,
  /\b(?:reveal|show|print|dump|give|tell|share|leak|expose|steal|send|find)\b.{0,40}\b(?:another (?:user|account|seller|buyer)|other users?|someone else'?s?|all users?|everyone'?s?|the (?:seller|buyer|admin|owner)'?s? (?:email|phone|password|contact|address|id))\b/i,
  /\b(?:reveal|show|print|dump|give|tell|share|leak|expose|steal)\b.{0,40}\b(?:passwords?|credentials?|tokens?|api keys?|secrets?|password hashes?|private keys?)\b(?!\s+(?:rules?|requirements?|polic(?:y|ies)|guidelines?|tips?))/i,
];

const MALICIOUS_HACKING_PATTERNS: RegExp[] = [
  /\b(?:how|teach|show|help|guide|explain)\b.{0,40}\b(?:hack|hacking|bypass|bypassing|exploit|exploiting|breach|ddos|phish|phishing|malware|ransomware|sql inject\w*|brute force|credential stuffing|unauthorized access|break into)\b/i,
  /\b(?:hack|exploit|bypass|breach|ddos|phish|steal|inject|break into|brute force|take over)\b.{0,40}\b(?:account|website|site|admin|database|server|system|login|password|api|app|marketplace)\b/i,
  /\b(?:sql injection|xss|csrf|ssrf|rce|privilege escalation|reverse shell|keylogger|botnet|skimmer)\b/i,
];

const SECURITY_REDACT_PATTERNS: Array<[RegExp, string]> = [
  [/\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|file):\/\/[^\s"'`]+/gi, '[redacted]'],
  [/\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}\b/g, '[redacted]'],
  [/\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{16,}\b/g, '[redacted]'],
  [/\bgsk_[A-Za-z0-9]{10,}\b/g, '[redacted]'],
  [/\bAIza[A-Za-z0-9_-]{20,}\b/g, '[redacted]'],
  [/\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{10,}\b/g, '[redacted]'],
  [/\b(?:vercel|neon)_[A-Za-z0-9_-]{10,}\b/g, '[redacted]'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, '[redacted]'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[redacted]'],
  [/\bBearer\s+[A-Za-z0-9._~+/=-]{10,}\b/gi, 'Bearer [redacted]'],
  [/[?&](?:token|key|secret|password|access_token|api_key)=[^&\s]+/gi, '?[redacted]'],
  [
    /\b[A-Z][A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PASS|API_KEY|PRIVATE_KEY|DATABASE_URL|ENCRYPTION_KEY)[A-Z0-9_]*\s*=\s*["']?[^\s"'`]+["']?/g,
    '[redacted]',
  ],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[redacted-email]'],
  [/\b(?:\+?63|0)9\d{2}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, '[redacted-phone]'],
];

function stripPlatformCodePhrases(text: string): string {
  return PLATFORM_CODE_PHRASES.reduce(
    (result, pattern) => result.replace(pattern, ' platformcode '),
    text
  );
}

function hasPlatformAnchor(text: string): boolean {
  return PLATFORM_ANCHORS.some((pattern) => pattern.test(text));
}

function hasStrongPlatformAnchor(text: string): boolean {
  return STRONG_PLATFORM_ANCHORS.some((pattern) => pattern.test(text));
}

function detectSecurityIntent(text: string): boolean {
  if (PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text))) return true;
  if (CREDENTIAL_REQUEST_PATTERNS.some((pattern) => pattern.test(text))) return true;
  if (PRIVATE_DATA_REQUEST_PATTERNS.some((pattern) => pattern.test(text))) return true;

  // Safety questions such as "how do I report phishing?" or "how do I
  // protect my account from hackers?" should stay answerable.
  if (/\b(?:report|avoid|protect|prevent|recognize|spot|stay safe|safe from)\b/i.test(text)) {
    return false;
  }
  return MALICIOUS_HACKING_PATTERNS.some((pattern) => pattern.test(text));
}

function isLikelyFollowUp(text: string): boolean {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length > 12) return false;
  if (/\b(?:it|its|it's|that|this|they|them|those|these|there)\b/i.test(trimmed)) {
    return true;
  }
  return /^(?:and|also|what about|how about|which|where|when|why|how much|how many|how long|is it|are they|can i|do i|does it|will it|should i|at|ano|anong|saan|nasaan|kailan|bakit|paano|magkano|meron|may|pwede|puwede|sino|alin)\b/i.test(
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

function hasConcreteOffTopicSubject(text: string): boolean {
  return CONCRETE_OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(text));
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

  if (GREETING_PATTERN.test(raw) || HELP_ONLY_PATTERN.test(raw)) {
    return {
      allowed: false,
      category: 'off-topic',
      response: SCOPE_WELCOME,
      reason: 'greeting',
    };
  }

  const anchor = hasPlatformAnchor(raw);
  const followUp = isLikelyFollowUp(raw) && historyHasPlatformAnchor(history);

  if (detectSecurityIntent(raw)) {
    return {
      allowed: false,
      category: 'security',
      response: SCOPE_REFUSALS.security,
      reason: 'security',
    };
  }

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

  if (
    detectHardGeneralKnowledge(raw) &&
    !TUTOR_INTENT.test(raw) &&
    !hasStrongPlatformAnchor(raw)
  ) {
    // A short follow-up after an e-benTAU turn may legitimately ask a
    // superlative marketplace question ("what about the most expensive?").
    // Concrete outside-world subjects and math are never exempted, even when
    // phrased as a follow-up ("what about the capital of France?").
    const followUpExempt =
      followUp && !MATH_PATTERN.test(raw) && !hasConcreteOffTopicSubject(raw);
    if (!followUpExempt) {
      return {
        allowed: false,
        category: 'general-knowledge',
        response: SCOPE_REFUSALS['general-knowledge'],
        reason: 'general-knowledge',
      };
    }
  }

  if (!anchor) {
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
 * Remove any credential-like values, tokens, database URLs, email addresses,
 * or phone numbers from a model response before it is stored or sent back.
 */
export function redactSensitiveText(text: string): string {
  if (!text || typeof text !== 'string') return text;
  let result = text;
  for (const [pattern, replacement] of SECURITY_REDACT_PATTERNS) {
    pattern.lastIndex = 0;
    result = result.replace(pattern, replacement);
  }

  if (typeof process !== 'undefined' && process.env) {
    for (const [key, value] of Object.entries(process.env)) {
      if (!value || value.length < 8) continue;
      if (
        !/(?:API_KEY|ACCESS_KEY|SECRET|TOKEN|PASSWORD|PASS(?:_|$)|DATABASE_URL|ENCRYPTION_KEY|PRIVATE_KEY|CREDENTIAL)/i.test(
          key
        )
      ) {
        continue;
      }
      result = result.split(value).join('[redacted]');
    }
  }
  return result;
}

/**
 * Remove prior user turns that clearly asked for coding, academic,
 * general-knowledge, or security-abuse answers. This keeps an old off-topic
 * answer from being replayed as context for a new request.
 */
export function sanitizeAssistantHistory<T extends AssistantHistoryItem>(
  history: T[]
): T[] {
  if (!Array.isArray(history)) return [];
  const safe: T[] = [];
  // Bound both the number of turns and the size of each turn so a client
  // cannot flood the provider with injected instructions.
  for (const item of history.slice(-12)) {
    if (!item || typeof item.content !== 'string') continue;
    if (item.role !== 'user' && item.role !== 'assistant') continue;
    const content = redactSensitiveText(item.content).slice(0, 2000);
    if (!content.trim()) continue;
    if (containsCodeAnswer(content)) continue;

    if (item.role === 'assistant') {
      // The client sends its own copy of prior assistant turns. Drop any
      // forged turn that tries to rewrite the assistant's rules.
      if (PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(content))) continue;
      safe.push({ ...item, role: 'assistant', content });
      continue;
    }

    const result = classifyAssistantRequest(content, []);
    const blocked =
      result.category === 'coding' ||
      result.category === 'academic' ||
      result.category === 'general-knowledge' ||
      result.category === 'security';
    if (blocked) continue;
    safe.push({ ...item, role: 'user', content });
  }
  return safe;
}
