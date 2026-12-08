/** Base class for every error the core is allowed to surface to adapters. */
export abstract class DomainError extends Error {
  abstract readonly code: string;
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** The caller sent something we cannot work with (maps to HTTP 400). */
export class InvalidInputError extends DomainError {
  readonly code = "INVALID_INPUT";
}

/** The model declined the request on policy grounds (maps to HTTP 422). */
export class GenerationRefusedError extends DomainError {
  readonly code = "REFUSED";
}

/** The model answered, but not with data that matches our contract (maps to HTTP 502). */
export class InvalidModelOutputError extends DomainError {
  readonly code = "INVALID_MODEL_OUTPUT";
}

/** The upstream provider is unavailable, rate-limited or misconfigured (maps to HTTP 503). */
export class GeneratorUnavailableError extends DomainError {
  readonly code = "UPSTREAM_UNAVAILABLE";
  constructor(
    message: string,
    readonly retryable: boolean = true,
  ) {
    super(message);
  }
}
