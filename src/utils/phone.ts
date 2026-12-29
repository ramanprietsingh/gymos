/**
 * Shared 10-digit mobile number sanitization and validation helpers.
 */

export const PHONE_VALIDATION_MESSAGE = 'Please enter a valid 10-digit mobile number.';

/**
 * Strips non-digit characters, removes a pasted +91/91 country prefix when 12 digits,
 * and caps the value strictly at 10 digits.
 */
export function sanitizePhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 10);
}

export function isValidTenDigitPhone(raw: string): boolean {
  return /^\d{10}$/.test(raw.trim());
}
