import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // the local voice engine (Kokoro) uses native ONNX Runtime: load it from node_modules, don't bundle it
  serverExternalPackages: ["kokoro-js", "@huggingface/transformers", "onnxruntime-node"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
