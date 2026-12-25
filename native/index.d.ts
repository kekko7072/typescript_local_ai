export interface Capabilities {
  streaming: boolean;
  structuredOutput: boolean;
  toolCalling: boolean;
  imageInput: boolean;
  modelPreparation: boolean;
}

export interface AvailabilityReport {
  availability: 'available' | 'downloadable' | 'downloading' | 'unavailable';
  reason?: string;
}

export interface AddonSession {
  prompt(input: string): Promise<string>;
  promptStreaming(input: string, onChunk: (chunk: string) => void): Promise<void>;
  cancel(): void;
  destroy(): void;
}

/** Matches `NativeAddon` in typescript_local_ai. */
export interface Addon {
  availability(): Promise<AvailabilityReport>;
  capabilities(): Promise<Capabilities>;
  createSession(options?: { systemPrompt?: string; temperature?: number; topK?: number }): Promise<AddonSession>;
}

export type AddonOptions =
  /** The operating system's model. The default. */
  | { backend?: 'auto' }
  /** A local Ollama server. */
  | { backend: 'ollama'; model?: string }
  /** Any OpenAI-compatible server on this machine. */
  | { backend: 'openai_compatible'; baseUrl: string; model?: string }
  /** A specific Ubuntu inference snap. Linux only. */
  | { backend: 'inference_snap'; snap: string };

/** An addon for a specific backend, to pass to `nativeBackend({ addon })`. */
export function createAddon(options?: AddonOptions): Addon;

export const availability: Addon['availability'];
export const capabilities: Addon['capabilities'];
export const createSession: Addon['createSession'];
declare const addon: Addon;
export default addon;
