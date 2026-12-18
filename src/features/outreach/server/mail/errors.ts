/** Throw from a provider only when it is certain nothing was delivered. Anything else => send_uncertain. */
export class MailDefiniteFailure extends Error {}
