import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { maskProfanity } from '@/lib/profanity';
import {
  classifyAssistantRequest,
  containsCodeAnswer,
  redactSensitiveText,
} from '@/lib/assistant-guardrails';

export const dynamic = 'force-dynamic';

async function getVerifiedUserId() {
  const session = await auth();
  const id = (session?.user as any)?.id;
  if (typeof id !== 'string' || !id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { status: true },
  });
  return user?.status === 'VERIFIED' ? id : null;
}

export async function GET() {
  const userId = await getVerifiedUserId();
  if (!userId) return NextResponse.json({ messages: [] }, { status: 401 });

  const chats = await prisma.assistantChat.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    take: 50,
  });

  const messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    createdAt: string;
  }> = [];

  for (const chat of chats) {
    const raw = chat.messagesJson as unknown;
    if (!Array.isArray(raw)) continue;

    // Hide exchanges from before the scope guard was added. Old coding,
    // academic, or general-knowledge answers must not reappear in the chat.
    const userTurn = raw.find(
      (item: any) => item?.role === 'user' && typeof item.content === 'string'
    ) as { content: string } | undefined;
    const assistantTurn = raw.find(
      (item: any) => item?.role === 'assistant' && typeof item.content === 'string'
    ) as { content: string } | undefined;
    if (userTurn) {
      const guardrail = classifyAssistantRequest(userTurn.content, []);
      const isHardBlocked =
        guardrail.category === 'coding' ||
        guardrail.category === 'academic' ||
        guardrail.category === 'general-knowledge' ||
        guardrail.category === 'security';
      if (
        isHardBlocked ||
        (assistantTurn && containsCodeAnswer(assistantTurn.content))
      ) {
        continue;
      }
    }

    raw.forEach((item: any, index: number) => {
      if (!item || (item.role !== 'user' && item.role !== 'assistant')) return;
      if (typeof item.content !== 'string') return;
      // Redact on read too, so old saved turns cannot expose credentials,
      // emails, or phone numbers after the fact.
      const content = maskProfanity(redactSensitiveText(item.content)).slice(0, 8000);
      if (!content.trim()) return;
      if (item.role === 'assistant' && containsCodeAnswer(content)) return;
      messages.push({
        id: `${chat.id}-${index}`,
        role: item.role,
        content,
        createdAt: (chat.createdAt instanceof Date ? chat.createdAt : new Date(chat.createdAt)).toISOString(),
      });
    });
  }

  return NextResponse.json({ messages });
}

export async function DELETE(_request: NextRequest) {
  const userId = await getVerifiedUserId();
  if (!userId) return NextResponse.json({ ok: false }, { status: 401 });

  await prisma.assistantChat.deleteMany({ where: { userId } });
  return NextResponse.json({ ok: true });
}
