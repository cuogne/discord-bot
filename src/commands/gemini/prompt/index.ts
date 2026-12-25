import { DISCORD_FORMAT_RULES } from './discord.ts';
import { STRUCTURED_OUTPUT_RULES } from './output.ts';
import { CORE_ROLE_RULES } from './system.ts';
import { buildSearchRules } from './search.ts';
import { buildTimeRules } from './time.ts';

const ATTACHMENT_RULES = `Attachment context:
- An image, PDF, or text file is attached to the user's message.
- Read it carefully and use it to answer. For images, describe only what is visible; for PDFs/text/code, reference the relevant parts.
- If the file is unreadable, blurry, or cut off, say so briefly instead of guessing.
- When writing code based on attached files, keep the conventions of the existing code.`;

export interface SystemInstructionOptions {
  hasAttachment: boolean;
  searchEnabled: boolean;
  hasWebContext: boolean;
  currentDateTime: string;
}

// buildSystemInstruction assembles the full system instruction for one Gemini request.
export function buildSystemInstruction({
  hasAttachment,
  searchEnabled,
  hasWebContext,
  currentDateTime,
}: SystemInstructionOptions): string {
  const sections = [
    CORE_ROLE_RULES,
    buildTimeRules(currentDateTime),
    buildSearchRules({
      searchEnabled,
      hasWebContext,
    }),
    STRUCTURED_OUTPUT_RULES,
    DISCORD_FORMAT_RULES,
  ];

  if (hasAttachment) {
    sections.push(ATTACHMENT_RULES);
  }

  return sections.join('\n\n');
}
