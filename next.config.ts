import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["pino"],
  poweredByHeader: false,
};

export default config;
