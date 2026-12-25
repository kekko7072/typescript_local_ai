# @typescript_local_ai/native

The Node.js addon for
[`typescript_local_ai`](https://github.com/kekko7072/typescript_local_ai). It
runs the operating system's own AI through
[`rust_local_ai`](https://github.com/kekko7072/rust_local_ai). Part of
[Universal Local AI](https://vezz.io/universal-local-ai).

```sh
npm install typescript_local_ai @typescript_local_ai/native
```

`typescript_local_ai` finds it by itself; use that package's API. Import this
one only to choose a backend:

```ts
import { createAddon } from '@typescript_local_ai/native';

createAddon({ backend: 'ollama', model: 'qwen3:0.6b' });
createAddon({ backend: 'openai_compatible', baseUrl: 'http://localhost:8080/v1' });
createAddon({ backend: 'inference_snap', snap: 'gemma4' }); // Ubuntu
```

Prebuilt for macOS, Windows and glibc Linux, on x64 and arm64.
