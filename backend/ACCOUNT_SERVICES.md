# Account verification and recovery services

Registration, email changes, password reset, mobile verification and email recovery use one-time codes with a 10-minute expiry, five verification attempts, and a 60-second resend cooldown. Codes are stored as keyed hashes. No development OTP or bypass is provided.

Configure these server-only values in `backend/.env` to enable the real providers:

- `RESEND_API_KEY` and `EMAIL_FROM` for email OTPs and security notices. Verify the sender domain with Resend.
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER` for SMS OTPs. Send phone numbers in E.164 format.

Without provider configuration, registration and recovery endpoints use generic responses to avoid revealing whether an account exists; no code is sent. Authenticated email or mobile change requests report provider setup errors. Configure both providers before enabling account creation in production.

Rental documents are stored under `backend/private-documents`, outside the static upload directory, and are served only through owner-checked or admin-checked authenticated routes. Back up this private directory securely and restrict filesystem access in production.
