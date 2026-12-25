import type { ChatInputCommandInteraction } from 'discord.js';

export async function sendReply(
  interaction: ChatInputCommandInteraction,
  parts: string[],
): Promise<void> {
  await interaction.editReply({
    content: parts[0] ?? '...',
    allowedMentions: { parse: [] },
  });

  for (let i = 1; i < parts.length; i += 1) {
    await interaction.followUp({
      content: parts[i] ?? '...',
      allowedMentions: { parse: [] },
    });
  }
}
