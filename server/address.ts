import type { IncomingMessage } from 'node:http';

/**
 * Where a request comes from. Online, everything arrives through the host's own door, which writes the visitor's address in a header.
 * That header can be made up by anyone, so it is only read there, and the limit for the whole day holds whatever it says.
 */
export function addressOf(req?: IncomingMessage): string | undefined {
  const told = process.env.RENDER ? String(req?.headers['x-forwarded-for'] ?? '').split(',')[0].trim().slice(0, 60) : '';
  return told || req?.socket?.remoteAddress || undefined;
}
