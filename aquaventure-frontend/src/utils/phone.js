// Shared contact-number rules: exactly 10 digits (0-9), nothing else.
// Must stay in step with the backend's ContactNumber.REGEX.

export const PHONE_LENGTH = 10
export const PHONE_RE = /^\d{10}$/
export const PHONE_MESSAGE = 'Contact number must be exactly 10 digits (numbers only)'
export const PHONE_PLACEHOLDER = '0771234567'

/** Keeps digits only and caps the value at 10 characters. */
export const sanitizePhone = (value) => String(value ?? '').replace(/\D/g, '').slice(0, PHONE_LENGTH)

/** Error message for a filled-in number that is not exactly 10 digits; undefined when valid or empty. */
export const phoneError = (value) => (value && !PHONE_RE.test(value) ? PHONE_MESSAGE : undefined)

/** Attributes for a plain <input> holding a contact number. */
export const phoneInputProps = { inputMode: 'numeric', maxLength: PHONE_LENGTH, autoComplete: 'tel' }

/**
 * Wraps an onChange handler so letters, spaces and symbols (typed or pasted) are dropped
 * and anything past 10 digits is cut off before the handler sees the event.
 */
export const withPhoneSanitizer = (handler) => (event) => {
  const clean = sanitizePhone(event.target.value)
  if (event.target.value !== clean) event.target.value = clean
  handler?.(event)
}
