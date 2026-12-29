import path from 'node:path';
import type { NextConfig } from 'next';

// The logo files live in `logo/`, one level above this app, so the bundler
// root has to include that folder for the image imports to resolve.
const workspaceRoot = path.join(__dirname, '..');

const nextConfig: NextConfig = {
  turbopack: { root: workspaceRoot },
  outputFileTracingRoot: workspaceRoot,
};

export default nextConfig;
