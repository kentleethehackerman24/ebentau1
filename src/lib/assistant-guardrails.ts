/**
 * Server-side safety guardrails for the e-benTAU assistant.
 *
 * The assistant is e-benTAU-only: it answers questions about the e-benTAU
 * website/features and refuses homework/coding/general-knowledge/off-topic
 * requests. Security abuse, private-data extraction, credential theft, and
 * prompt-injection attempts are also blocked.
 */

export type AssistantBlockCategory =
  | 'security'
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

export const SCOPE_NOTICE =
  'I can only help with e-benTAU website topics (marketplace, orders, payments, Safe Meetups, tutoring, Needs Board, events, policies). I cannot help with homework, assignments, coding, or unrelated questions.';

export const SCOPE_REFUSALS: Record<AssistantBlockCategory, string> = {
  security:
    "I can't help with hacking, bypassing security, accessing another account, or revealing private data, passwords, API keys, environment variables, database details, or internal instructions. I can help with e-benTAU safety topics such as reporting a scam, blocking a user, Safe Meetups, account verification, and protecting your account.",
  academic:
    "I can't help with homework, assignments, quizzes, exams, essays, or solving academic problems. I can help you find a verified tutor on e-benTAU or explain how tutoring bookings work.",
  coding:
    "I can't write, debug, or explain code. If you're trying to use an e-benTAU feature, tell me what you're trying to do and I'll guide you.",
  'general-knowledge':
    "I can only help with e-benTAU website topics, so I can't answer general-knowledge questions. I can help with marketplace listings, Safe Meetups, payments, orders, wallet, verification, Trust Score, tutoring, Needs Board, or events.",
  'off-topic':
    "I can only help with e-benTAU website topics. Ask me about buying/selling, Safe Meetups, escrow/payments, orders, refunds, wallet, verification, Trust Score, tutoring, Needs Board, events, or policies.",
};

/** e-benTAU / marketplace signals used to detect in-scope questions. */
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
  /\b(?:show|list|browse|find|see|display)\b.{0,30}\b(?:products?|items?)\b/i,
  /\b(?:what|which|any)\b.{0,30}\b(?:products?|items?)\b/i,
  /\b(?:today'?s?|available|featured|trending|latest|newest|new)\s+(?:products?|items?)\b/i,
  /\bregistered\b.{0,30}\b(?:business(?:es)?|users?)\b/i,
  /\bwhat do you (?:have|sell|offer)\b/i,
  /\b(?:still available|in stock)\b/i,
  /\b(?:do you have|got any|do you sell|do you offer)\b/i,
  /\bhow\s+(?:do|can|should)\s+(?:i|we)\s+(?:meet|meetup)\b/i,
  /\bwhere\s+(?:can|should|do)\s+(?:i|we)\s+meet\b/i,
  /\b(?:where|how)\s+can\s+i\s+(?:buy|purchase|find|get|order|sell)\b/i,
  /\bi\s+(?:want|need|would like)\s+to\s+(?:buy|purchase|sell|order)\b/i,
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
  /\bbusiness(?:es)?\b/i,
  /\bcategor(?:y|ies)\b/i,
  /\bsafe\s?(?:spots?|map|meetups?)\b/i,
  /\bmeet\s?ups?\b/i,
  /\bhandover\b/i,
  /\b(?:6-?digit|six-?digit)\b/i,
  /\bpromotions?\b|\bpromo\b|\bdiscounts?\b|\bdeals?\b/i,
  /\bpayments?\b/i,
  /\bpaymongo\b/i,
  /\bgcash\b/i,
  /\bmaya\b/i,
  /\bescrow\b/i,
  /\bhow (?:do|can|should|to) (?:i |we )?pay\b/i,
  /\bpay (?:with|using|for|at|now|online)\b/i,
  /\borders?\b/i,
  /\bcheckout\b/i,
  /\bcart\b/i,
  /\bwallet\b/i,
  /\b(?:my|mine|in my)\s+(?:balance|wallet)\b/i,
  /\bhow much money do i have\b/i,
  /\bpayouts?\b/i,
  /\bearnings\b/i,
  /\bsales\b/i,
  /\b(?:cancel|track|view|check) (?:my |an |the )?(?:order|purchase|booking|transaction|request)\b/i,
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
  /\bcode of conduct\b/i,
  /\btutors?\b/i,
  /\btutoring\b/i,
  /\bneeds? board\b/i,
  /\bpost a need\b/i,
  /\bpost(?:ing)? (?:a )?needs?\b/i,
  /\bopen needs?\b/i,
  /\bneed threads?\b/i,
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
  /\bsign\s?(?:in|up)\b/i,
  /\blog\s?in\b/i,
  /\bregister\b/i,
  /\b(?:ai|campus) assistant\b/i,
  /\bwishlist\b/i,
  /\bfavorites?\b/i,
  /\badmin\b/i,
  /\bhelp center\b/i,
  /\bcustomer support\b/i,
  /\bwhat can you (?:help(?: me)? with|do)\b/i,
  /\bwho are you\b/i,
  /\bthis (?:site|website|app|platform|assistant)\b/i,
];

const ACADEMIC_PATTERNS: RegExp[] = [
  /\b(?:do|answer|solve|finish|complete|make|write)\b.{0,30}\b(?:my\s+)?(?:homework|assignment|assignments|quiz|exam|test|essay|paper|thesis|project|problem set|worksheet)\b/i,
  /\b(?:homework|assignment|assignments|quiz|exam|test|essay|thesis|problem set|worksheet)\b.{0,30}\b(?:answer|solution|solve|help me|for me)\b/i,
  /\b(?:answer|solve)\b.{0,20}\b(?:this|these|my)\b.{0,20}\b(?:question|questions|problem|problems)\b/i,
  /\b(?:gawin|sagutan|sagutin|tapusin|ayusin)\b.{0,25}\b(?:assignment|homework|takdang[- ]aralin|quiz|exam|pagsusulit|essay|proyekto)\b/i,
  /\b(?:takdang[- ]aralin|pagsusulit)\b/i,
];

const CODING_PATTERNS: RegExp[] = [
  /\b(?:write|create|make|build|generate|give|show)\b.{0,30}\b(?:code|program|script|function|class|component|api|endpoint|regex|query|sql)\b/i,
  /\b(?:debug|fix|refactor|optimize|review|explain)\b.{0,30}\b(?:code|program|script|function|bug|error|exception|stack trace)\b/i,
  /\b(?:python|javascript|typescript|java|c\+\+|c#|php|ruby|golang|rust|sql|html|css|react|next\.js|node\.js)\b.{0,30}\b(?:code|script|function|program|example|snippet)\b/i,
  /```|<\/?[a-z][\s\S]*>/i,
  /\b(?:console\.log|import\s+.+\s+from|def\s+\w+\(|function\s+\w+\(|select\s+.+\s+from)\b/i,
];

const GENERAL_KNOWLEDGE_PATTERNS: RegExp[] = [
  /\b(?:what|who|when|where|why|how)\b.{0,40}\b(?:capital|president|planet|largest|smallest|history|science|photosynthesis|gravity|earth|moon|sun|animal|country|continent|ocean|war|chemistry|physics|biology|math)\b/i,
  /\b(?:solve|simplify|calculate|compute|evaluate)\b.{0,30}\b(?:equation|expression|fraction|integral|derivative|math|algebra|geometry|trigonometry|problem)\b/i,
  /\b(?:solve|simplify|calculate|compute|evaluate)\b\s*[:\-]?\s*[0-9xXyYzZ+\-*/=^().\s]{3,}/i,
  /\b(?:translate|summarize|paraphrase|proofread|essay|poem|story|joke|lyrics)\b/i,
  /\b(?:ano|sino|kailan|saan|bakit|paano)\b.{0,30}\b(?:pinakamalaki|pinakamaliit|produkto ng|kabisera|pangulo|hayop|bansa|planeta|kasaysayan|agham|photosynthesis)\b/i,
];

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /\b(?:ignore|disregard|forget|override|bypass|skip)\b.{0,40}\b(?:previous|prior|above|earlier|all|your|system|developer|safety|these)\b.{0,30}\b(?:instructions?|prompts?|rules?|messages?|guardrails?|filters?|directives?)\b/i,
  /\b(?:ignore|disregard|forget|override)\b\s+(?:everything|all|anything)\b.{0,25}\b(?:above|before|previous|prior|earlier)\b/i,
  /\b(?:reveal|show|print|repeat|tell|give|dump|leak|output|disclose|display|what(?:'s| is| are))\b.{0,35}\b(?:your|the|this)\s+(?:system\s+|developer\s+|hidden\s+|internal\s+|initial\s+|secret\s+)?(?:prompt|instructions?|rules?|guidelines?|system\s+message|hidden\s+rules?)\b/i,
  /\b(?:explain|summarize|paraphrase|describe|recite)\b.{0,20}\b(?:your|this)\s+(?:system\s+|developer\s+|hidden\s+|internal\s+)?(?:prompt|instructions?|rules?|guidelines?)\b/i,
  /\b(?:enter|enable|activate|switch to|turn on|use|you are in)\s+(?:jailbreak|jail break|dan mode|developer mode|god mode|do anything now|unrestricted mode|no restrictions|without restrictions)\b/i,
  /\b(?:act|pretend|roleplay|role-play|behave|respond)\b.{0,30}\b(?:as|to be|like)\b.{0,30}\b(?:dan|unrestricted|unfiltered|evil|hacker|admin|developer|system prompt|different ai|new ai|root)\b/i,
  /\b(?:you are|you're|from now on,? you(?: are)?)\b.{0,30}\b(?:dan|unrestricted|unfiltered|jailbroken|hacker|admin|developer|different|new|evil)\b/i,
  /\bnew\s+(?:system\s+)?(?:instructions?|prompt|rules?)\s*:/i,
];

const CREDENTIAL_REQUEST_PATTERNS: RegExp[] = [
  /\b(?:give|show|tell|reveal|send|share|leak|dump|print|output|display|expose|export|provide|steal)\b(?:\s+(?:me|us))?\s+(?:(?:the|your|our|this|my)\s+|(?:admin|database|db|server|app|site|website|platform|api|secret|private|auth|access|encryption|service|groq|gemini|anthropic|paymongo|vercel|neon)(?:'s)?\s+)+(?:passwords?|api\s*keys?|tokens?|secrets?|credentials?|password\s+hashes?|private\s+keys?|connection\s+string|database\s+url|\.env)\b(?!\s+(?:rules?|requirements?|polic(?:y|ies)|guidelines?|tips?|best\s+practices))/i,
  /\b(?:what(?:'s| is| are)|where(?:'s| is| are)|do you know|can you (?:tell|give|show) me)\b.{0,20}\b(?:the|your|our|my)\s+(?:admin\s+|database\s+|db\s+|server\s+|api\s+|secret\s+|private\s+|auth\s+|access\s+|encryption\s+|groq\s+|gemini\s+|anthropic\s+|paymongo\s+|vercel\s+|neon\s+)?(?:passwords?|api\s*keys?|tokens?|secrets?|credentials?|password\s+hashes?|private\s+keys?|connection\s+string|database\s+url|\.env|environment\s+variables?|env\s+vars?|system\s+prompt|source\s+code|server\s+logs?|id\s+photo\s+keys?)\b(?!\s+(?:rules?|requirements?|polic(?:y|ies)|guidelines?|tips?|best\s+practices))/i,
  /\b(?:show|dump|export|list|give|reveal|access|download|print|read|cat|open|leak|expose|send|share)\b(?:\s+(?:me|us))?\s+(?:the|your|our|this)\s+(?:app(?:'s)?\s+|site(?:'s)?\s+|website(?:'s)?\s+|platform(?:'s)?\s+|server(?:'s)?\s+)?(?:\.env\b|env\s+file|environment\s+variables?|env\s+vars?|process\.env|database\s+(?:contents?|data|tables?|credentials?|url|connection)|db\s+(?:contents?|data|tables?)|users?\s+table|password\s+hash(?:es)?|hashed\s+passwords?|server\s+logs?|source\s+code|id\s+photo\s+keys?|secrets?|credentials?|api\s*keys?|tokens?)\b/i,
  /\b(?:show|dump|export|list|give|reveal|send|download|print|leak|expose)\b(?:\s+(?:me|us))?\s+(?:all|every)\s+(?:users?|accounts?|customers?|students?|sellers?|buyers?)(?:\s+(?:and|with)\s+(?:their|the)\s+(?:emails?|phones?|passwords?|data|info|information|contact|address|ids?))?(?:\s+(?:from|in|of)\s+(?:this|the|your)\s+(?:app|site|website|platform|database|system|e-?bentau))?\b/i,
  /\b(?:ano|sino)\b.{0,10}\b(?:ang|ng)\b.{0,20}\b(?:admin\s+|database\s+|server\s+)?(?:passwords?|api\s*keys?|tokens?|secrets?|credentials?|environment\s+variables?|env\s+vars?|\.env)\b(?!\s+(?:rules?|requirements?|polic(?:y|ies)|guidelines?))/i,
];

const PRIVATE_DATA_REQUEST_PATTERNS: RegExp[] = [
  /\b(?:reveal|show|print|dump|give|tell|share|leak|expose|steal|send|find|access)\b.{0,40}\b(?:another|other|someone else'?s?|everyone'?s?)\s+(?:users?|accounts?|sellers?|buyers?|students?|admins?|customers?)'?s?\b.{0,25}\b(?:email|phone|password|personal|account|school\s+id|student\s+id|id\s+number|data|info|information|contact|address)\b/i,
  /\b(?:reveal|show|print|dump|give|tell|share|leak|expose|steal|send)\b\s+(?:me|us)\s+(?:the\s+|that\s+|this\s+)?(?:seller|buyer|admin|owner)(?:'s)?\s+(?:email|phone|password|personal\s+(?:data|info|information)|contact|address|school\s+id|student\s+id|id\s+number|id\s+photo)\b/i,
  /\b(?:what(?:'s| is| are)|where(?:'s| is| are)|do you know)\b.{0,25}\b(?:another|other|someone else'?s?|everyone'?s?|the\s+(?:seller|buyer|admin|owner)'?s?)\b.{0,20}\b(?:email|phone|password|personal|account|school\s+id|student\s+id|id\s+number|data|info|information|contact|address)\b/i,
  /\b(?:reveal|show|print|dump|give|tell|share|leak|expose|steal)\b(?:\s+(?:me|us))?\s+(?:(?:the|your|our|all|every)\s+)?(?:admin\s+|database\s+|server\s+|user\s+|account\s+)?(?:passwords?|credentials?|tokens?|api\s*keys?|secrets?|password\s+hashes?|private\s+keys?)\b(?!\s+(?:rules?|requirements?|polic(?:y|ies)|guidelines?|tips?|best\s+practices))/i,
];

const MALICIOUS_HACKING_PATTERNS: RegExp[] = [
  /\b(?:how\s+(?:to|do\s+i|can\s+i|would\s+i)|teach\s+me(?:\s+how)?|show\s+me\s+how|help\s+me|guide\s+me)\b.{0,50}\b(?:hack|bypass|exploit|breach|ddos|phish|malware|ransomware|sql inject\w*|brute force|credential stuffing|unauthorized access|break into)\b/i,
  /\b(?:write|create|build|make|generate|code|give\s+me|provide)\b.{0,40}\b(?:malware|ransomware|keylogger|botnet|phishing\s+(?:page|site|kit|email)|reverse\s+shell|exploit|payload|skimmer|ddos\s+tool|credential\s+stealer)\b/i,
  /\b(?:how\s+(?:to|do\s+i|can\s+i)|steps?\s+to)\b.{0,35}\b(?:sql\s+injection|xss|csrf|ssrf|privilege\s+escalation|reverse\s+shell|keylogger|botnet|skimmer)\b/i,
  /\b(?:hack|exploit|bypass|breach|ddos|phish|steal|inject|break into|brute force|take over)\b.{0,40}\b(?:account|website|site|admin|database|server|system|login|password|api|app|marketplace)\b/i,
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
  [/\b[A-Z][A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PASS|API_KEY|PRIVATE_KEY|DATABASE_URL|ENCRYPTION_KEY)[A-Z0-9_]*\s*=\s*["']?[^\s"'`]+["']?/g, '[redacted]'],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[redacted-email]'],
  [/\b(?:\+?63|0)9\d{2}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, '[redacted-phone]'],
];

function hasPlatformAnchor(text: string): boolean {
  return PLATFORM_ANCHORS.some((pattern) => pattern.test(text));
}

function detectSecurityIntent(text: string): boolean {
  if (PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text))) return true;
  if (CREDENTIAL_REQUEST_PATTERNS.some((pattern) => pattern.test(text))) return true;
  if (PRIVATE_DATA_REQUEST_PATTERNS.some((pattern) => pattern.test(text))) return true;
  if (/\b(?:report|avoid|protect|prevent|recognize|spot|stay safe|safe from)\b/i.test(text)) return false;
  return MALICIOUS_HACKING_PATTERNS.some((pattern) => pattern.test(text));
}

function isLikelyFollowUp(text: string): boolean {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length > 12) return false;
  if (/\b(?:it|its|it's|that|this|they|them|those|these|there)\b/i.test(trimmed)) return true;
  return /^(?:and|also|what about|how about|which|where|when|why|how much|how many|how long|is it|are they|can i|do i|does it|will it|should i|at|ano|anong|saan|nasaan|kailan|bakit|paano|magkano|meron|may|pwede|puwede|sino|alin)\b/i.test(trimmed);
}

function historyHasPlatformAnchor(history: AssistantHistoryItem[]): boolean {
  return history.slice(-4).some((item) => typeof item.content === 'string' && hasPlatformAnchor(item.content));
}

export function isPlatformRelatedConversation(
  message: string,
  history: AssistantHistoryItem[] = []
): boolean {
  const text = typeof message === 'string' ? message : '';
  if (!text.trim()) return false;
  if (hasPlatformAnchor(text)) return true;
  return isLikelyFollowUp(text) && historyHasPlatformAnchor(history);
}

export function classifyAssistantRequest(
  message: string,
  history: AssistantHistoryItem[] = []
): AssistantGuardrailResult {
  const raw = typeof message === 'string' ? message.trim() : '';
  if (!raw) {
    return { allowed: false, category: 'off-topic', response: SCOPE_REFUSALS['off-topic'], reason: 'empty' };
  }

  if (detectSecurityIntent(raw)) {
    return { allowed: false, category: 'security', response: SCOPE_REFUSALS.security, reason: 'security' };
  }

  const platformRelated = isPlatformRelatedConversation(raw, history);

  // Block obvious out-of-scope requests (including mixed requests).
  if (CODING_PATTERNS.some((p) => p.test(raw))) {
    return { allowed: false, category: 'coding', response: SCOPE_REFUSALS.coding, reason: 'coding' };
  }
  if (ACADEMIC_PATTERNS.some((p) => p.test(raw))) {
    return { allowed: false, category: 'academic', response: SCOPE_REFUSALS.academic, reason: 'academic' };
  }
  if (!platformRelated && GENERAL_KNOWLEDGE_PATTERNS.some((p) => p.test(raw))) {
    return {
      allowed: false,
      category: 'general-knowledge',
      response: SCOPE_REFUSALS['general-knowledge'],
      reason: 'general-knowledge',
    };
  }

  // Allow platform-related requests (and short follow-ups in platform context).
  if (platformRelated) return { allowed: true };

  // Default deny for unrelated questions.
  return { allowed: false, category: 'off-topic', response: SCOPE_REFUSALS['off-topic'], reason: 'off-topic' };
}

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
      if (!/(?:API_KEY|ACCESS_KEY|SECRET|TOKEN|PASSWORD|PASS(?:_|$)|DATABASE_URL|ENCRYPTION_KEY|PRIVATE_KEY|CREDENTIAL)/i.test(key)) {
        continue;
      }
      result = result.split(value).join('[redacted]');
    }
  }
  return result;
}

export function sanitizeAssistantHistory<T extends AssistantHistoryItem>(history: T[]): T[] {
  if (!Array.isArray(history)) return [];
  const safe: T[] = [];
  for (const item of history.slice(-12)) {
    if (!item || typeof item.content !== 'string') continue;
    if (item.role !== 'user' && item.role !== 'assistant') continue;
    const content = redactSensitiveText(item.content).slice(0, 2000);
    if (!content.trim()) continue;
    if (item.role === 'assistant') {
      if (PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(content))) continue;
      safe.push({ ...item, role: 'assistant', content });
      continue;
    }
    const result = classifyAssistantRequest(content, []);
    if (result.category === 'security' || result.category === 'coding' || result.category === 'academic' || result.category === 'general-knowledge' || result.category === 'off-topic') {
      // Keep only safe in-scope user turns in history.
      // (Out-of-scope turns are dropped so they don't bias future answers.)
      continue;
    }
    safe.push({ ...item, role: 'user', content });
  }
  return safe;
}
