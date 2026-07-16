import "dotenv/config";

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function bool(name: string, fallback = false): boolean {
  const value = process.env[name];
  if (value === undefined) return fallback;
  return value.toLowerCase() === "true";
}

export const config = {
  env: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3000),
  logLevel: process.env.LOG_LEVEL ?? "info",

  whatsapp: {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN ?? "",
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN ?? "change-me",
    appSecret: process.env.WHATSAPP_APP_SECRET ?? "",
  },

  rails: {
    mtnMomo: {
      enabled: bool("MTN_MOMO_ENABLED", true),
      baseUrl: process.env.MTN_MOMO_BASE_URL ?? "https://proxy.momoapi.mtn.com",
      subscriptionKey: process.env.MTN_MOMO_SUBSCRIPTION_KEY ?? "",
      apiUser: process.env.MTN_MOMO_API_USER ?? "",
      apiKey: process.env.MTN_MOMO_API_KEY ?? "",
      targetEnvironment: process.env.MTN_MOMO_TARGET_ENVIRONMENT ?? "sandbox",
      callbackUrl: process.env.MTN_MOMO_CALLBACK_URL ?? "",
    },
    zainMgurush: {
      enabled: bool("ZAIN_MGURUSH_ENABLED", false),
      baseUrl: process.env.ZAIN_MGURUSH_BASE_URL ?? "",
      apiKey: process.env.ZAIN_MGURUSH_API_KEY ?? "",
      callbackUrl: process.env.ZAIN_MGURUSH_CALLBACK_URL ?? "",
    },
    digitelMoney: {
      // Disabled by default: product maturity in South Sudan is unconfirmed.
      // See docs/rails-status.md before enabling.
      enabled: bool("DIGITEL_MONEY_ENABLED", false),
      baseUrl: process.env.DIGITEL_MONEY_BASE_URL ?? "",
      apiKey: process.env.DIGITEL_MONEY_API_KEY ?? "",
    },
    ecobank: {
      enabled: bool("ECOBANK_ENABLED", false),
      baseUrl: process.env.ECOBANK_BASE_URL ?? "",
      apiKey: process.env.ECOBANK_API_KEY ?? "",
    },
    stanbic: {
      enabled: bool("STANBIC_ENABLED", false),
      baseUrl: process.env.STANBIC_BASE_URL ?? "",
      apiKey: process.env.STANBIC_API_KEY ?? "",
    },
    equity: {
      enabled: bool("EQUITY_ENABLED", false),
      baseUrl: process.env.EQUITY_BASE_URL ?? "",
      apiKey: process.env.EQUITY_API_KEY ?? "",
    },
  },

  database: {
    url: process.env.DATABASE_URL ?? "",
  },
};

export { required };
