import type { Part } from '@google/genai';
import type { GeminiAttachment } from '../types/types.ts';

// buildUserContents builds the user message parts from the prompt, attachment, and web context.
export function buildUserContents(
  prompt: string,
  attachment?: GeminiAttachment,
  webContext?: string,
): Part[] {
  // add the file name for text attachments so the model knows the context
  const attachmentLabel =
    attachment?.kind === 'text' ? `\n\n[Attached file: ${attachment.name}]` : '';
  const parts: Part[] = [{ text: `${prompt}${attachmentLabel}` }];

  if (attachment) {
    parts.push({
      inlineData: {
        mimeType: attachment.mimeType,
        data: attachment.data,
      },
    });
  }

  if (webContext) {
    parts.push({
      text: webContext,
    });
  }

  return parts;
}
