export class RailNotAvailableError extends Error {
  constructor(rail: string) {
    super(`Rail "${rail}" is not enabled or not configured.`);
    this.name = "RailNotAvailableError";
  }
}

export class RailRequestError extends Error {
  readonly cause: unknown;

  constructor(rail: string, cause: unknown) {
    super(`Rail "${rail}" rejected the request-to-pay call.`);
    this.name = "RailRequestError";
    this.cause = cause;
  }
}

export class UnknownProviderError extends Error {
  constructor(msisdn: string) {
    super(`Could not determine a mobile money provider for ${msisdn}.`);
    this.name = "UnknownProviderError";
  }
}
