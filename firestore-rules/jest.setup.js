// jest-environment-node@27.5.1 (bundled with react-scripts@5.0.1) does not forward Node's
// native fetch/Headers/Request/Response into the sandboxed test global, but
// @firebase/rules-unit-testing's emulator discovery calls `fetch` directly. Polyfill from
// `undici` (already resolved in node_modules as a transitive dependency of firebase-tools;
// implements the Fetch API standalone, no dependency on the host process's global fetch).
// undici's own module init reads global.ReadableStream at require-time, so the stream/web
// polyfill must be assigned before requiring undici.
const { ReadableStream, WritableStream, TransformStream } = require('node:stream/web');
Object.assign(global, { ReadableStream, WritableStream, TransformStream });

const { fetch, Headers, Request, Response } = require('undici');

Object.assign(global, { fetch, Headers, Request, Response });
