import { MessageFlags } from 'discord.js';
import type { ChatInputCommandInteraction } from 'discord.js';
import {
  setCommandUsageDetails,
  setCommandUsageError,
  setCommandUsageRejection,
  setGeminiUsageLog,
} from '../../../logging/context.ts';
import { handleUserCooldown } from '../../../utils/cooldown.ts';
import { GeminiApiKeyError, isGeminiConfigured } from '../../../core/gemini/config.ts';
import { getGeminiClient } from '../../../core/gemini/client.ts';
import { generateAnswer, prepareWebContext, resolveGeminiModels } from './answer.ts';
import { GEMINI_COOLDOWN_MS } from '../utils/config.ts';
import { downloadGeminiAttachment } from '../utils/attachment.ts';
import { buildAttachmentPreview } from '../utils/embed.ts';
import { sendReply } from '../utils/reply.ts';
import { getGeminiErrorMessage } from '../utils/error.ts';
import { buildDiscordReply } from '../output/discord.ts';
import type { GeminiAttachment } from '../types/types.ts';

// handleGemini validates the interaction, prepares search and attachment in parallel, then replies.
export async function handleGemini(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!isGeminiConfigured()) {
    setCommandUsageError(interaction, new GeminiApiKeyError());
    await interaction.reply({
      content: 'Chưa cấu hình Gemini API key, không thể sử dụng lệnh này',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (await handleUserCooldown(interaction, GEMINI_COOLDOWN_MS)) {
    setCommandUsageRejection(interaction, 'cooldown');
    return;
  }

  // handle Gemini prompt and attachment
  const prompt = interaction.options.getString('prompt', true);
  const selectedModel = interaction.options.getString('model') ?? undefined;
  const selectedAttachment = interaction.options.getAttachment('attachment');
  const forceWebSearch = interaction.options.getBoolean('search') ?? false;

  const ai = getGeminiClient();
  let startedAt: number | undefined;
  let modelUsed: string | undefined;

  try {
    // resolve the model list once before deferring and preparing search
    const models = resolveGeminiModels(selectedModel);
    await interaction.deferReply();

    startedAt = Date.now(); // start to measure response time

    // prepare download attachment in parallel
    const attachmentPromise: Promise<GeminiAttachment | undefined> = selectedAttachment
      ? downloadGeminiAttachment(selectedAttachment)
      : Promise.resolve(undefined);

    // prepare web context
    const [search, attachment] = await Promise.all([
      prepareWebContext(prompt, forceWebSearch),
      attachmentPromise,
    ]);

    if (attachment) {
      // send a preview of the attachment to the user
      await interaction.editReply({
        embeds: [buildAttachmentPreview(attachment)],
      });
    }

    // one request per model, falling back to the next model on retryable errors
    const result = await generateAnswer(ai, prompt, attachment, models, search);
    modelUsed = result.model;

    // after receiving the answer, build the Discord reply and send it in chunks
    const reply = buildDiscordReply(result);
    await sendReply(interaction, reply.parts);

    setGeminiUsageLog(interaction, {
      model: result.model,
      responseTimeMs: Date.now() - startedAt,
      tokensInput: result.tokensInput,
      tokensOutput: result.tokensOutput,
    });
  } catch (error) {
    setCommandUsageError(interaction, error);
    if (startedAt !== undefined) {
      setCommandUsageDetails(interaction, {
        geminiFailure: {
          model: modelUsed,
          responseTimeMs: Date.now() - startedAt,
        },
      });
    }

    const message = getGeminiErrorMessage(error);

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(message);
    } else {
      await interaction.reply({
        content: message,
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}
