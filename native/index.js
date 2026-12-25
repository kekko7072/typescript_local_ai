import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/** `linux-x64-musl`, `darwin-arm64`, ... The folder a prebuilt addon is in. */
function target() {
  const musl = process.platform === 'linux' && !process.report.getReport().header.glibcVersionRuntime;
  return `${process.platform}-${process.arch}${musl ? '-musl' : ''}`;
}

let binding;
function load() {
  if (binding) return binding;
  const name = target();
  try {
    binding = require(`./prebuilds/${name}/native.node`);
  } catch (cause) {
    const missing = cause?.code === 'MODULE_NOT_FOUND';
    throw new Error(missing ? `no prebuilt addon for ${name}` : `the ${name} addon failed to load: ${cause.message}`, {
      cause,
    });
  }
  return binding;
}

/** Bridge error codes in typescript_local_ai's vocabulary. */
const CODES = {
  unavailable: 'unavailable',
  session_busy: 'busy',
  session_closed: 'session-destroyed',
  model_closed: 'session-destroyed',
  unsupported_capability: 'unsupported',
  invalid_config: 'invalid-input',
  cancelled: 'cancelled',
};

function fail(code, message, reason) {
  return Object.assign(new Error(message), { code, ...(reason && { reason }) });
}

function request(method, fields = {}, onChunk) {
  return new Promise((resolve, reject) => {
    load().call(JSON.stringify({ method, ...fields }), (kind, json) => {
      const value = JSON.parse(json);
      if (kind === 'chunk') onChunk?.(value);
      else if (kind === 'done') resolve(value);
      else reject(fail(CODES[value.code] ?? 'generation-failed', value.message, value.reason));
    });
  });
}

/**
 * The model exists or can be made ready, but not right now. Only Windows lets
 * an app ask for the download; elsewhere the OS decides when it happens.
 */
function report({ backend, availability }) {
  const { available, reason, detail } = availability;
  if (available) return { availability: 'available' };
  const pending = backend.kind === 'windows_ai' ? 'downloadable' : 'downloading';
  return {
    availability: reason === 'model_not_ready' && backend.system_managed_model ? pending : 'unavailable',
    reason: detail ?? reason ?? undefined,
  };
}

export function createAddon({ backend, model, baseUrl, snap } = {}) {
  let opening;
  const open = () => {
    opening ??= request('open_model', { backend, model, base_url: baseUrl, snap }).then((opened) => opened.model);
    // A failure is reported to this caller, and the next one tries again.
    opening.catch(() => (opening = undefined));
    return opening;
  };
  const status = async () => request('status', { model: await open() });

  return {
    async availability() {
      return report(await status());
    },

    async capabilities() {
      const { backend: info, capabilities } = await status();
      return {
        streaming: capabilities.streaming,
        toolCalling: capabilities.tool_calling,
        // The session API has no way to pass a schema or an image yet.
        structuredOutput: false,
        imageInput: false,
        modelPreparation: info.kind === 'windows_ai',
      };
    },

    async createSession({ systemPrompt, temperature, topK } = {}) {
      if (topK !== undefined) throw fail('unsupported', 'topK is not supported by the native backend.');
      const id = await open();
      if (report(await status()).availability === 'downloadable') await request('prepare', { model: id });
      const { session } = await request('open_session', {
        model: id,
        instructions: systemPrompt,
        config: { temperature },
      });
      return {
        prompt: async (prompt) => (await request('generate', { session, prompt })).text,
        promptStreaming: async (prompt, onChunk) => {
          await request('stream', { session, prompt }, onChunk);
        },
        cancel: () => void request('cancel', { session }).catch(() => {}),
        destroy: () => void request('close_session', { session }).catch(() => {}),
      };
    },
  };
}

const addon = createAddon();
export const { availability, capabilities, createSession } = addon;
export default addon;
