export type GeminiAttachmentKind = 'image' | 'pdf' | 'text';

export interface GeminiAttachment {
  kind: GeminiAttachmentKind;
  name: string;
  url: string;
  mimeType: string;
  data: string;
}

export interface GeminiSource {
  title: string;
  url: string;
}
