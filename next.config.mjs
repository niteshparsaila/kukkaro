import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export default {
  devIndicators: false,
  poweredByHeader: false,
  outputFileTracingRoot: dirname(fileURLToPath(import.meta.url)),
};
