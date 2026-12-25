import { GeminiApiKeyError, GeminiConfigError } from '../../../core/gemini/config.ts';
import { isTimeoutError } from '../../../core/gemini/errors.ts';
import { GeminiOutputError } from '../output/parse.ts';
import { GeminiAttachmentError } from '../utils/attachment.ts';

export function getGeminiErrorMessage(error: unknown): string {
  if (error instanceof GeminiConfigError) {
    return 'Chưa cấu hình GEMINI_MODELS, không thể sử dụng lệnh này.';
  }

  if (error instanceof GeminiApiKeyError) {
    return 'Chưa cấu hình Gemini API key, không thể sử dụng lệnh này';
  }

  if (error instanceof GeminiAttachmentError) {
    return 'Không thể xử lý ảnh hoặc file PDF. Vui lòng kiểm tra định dạng và kích thước file.';
  }

  if (error instanceof GeminiOutputError) {
    return 'Không nhận được phản hồi hợp lệ từ Gemini. Vui lòng thử lại.';
  }

  if (isTimeoutError(error)) {
    return 'AI dỏm nên phản hồi hơi lâu, hãy donate cho chủ bot để nâng cấp model.';
  }

  return 'Đã xảy ra lỗi khi gọi Gemini. Vui lòng thử lại.';
}
