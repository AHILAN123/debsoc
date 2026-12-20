import dotenv from 'dotenv';
import express from 'express';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { body } from 'express-validator';
import { Resend } from 'resend';
import prisma from '../config/db.js';
import { createToken } from '../utils/token.js';
import { validate } from '../middlewares/validate.middleware.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { generateOtp, hashOtp, verifyOtpHash } from '../utils/otp.js';
import { crossSiteCookieOptions } from '../config/cookie-options.js';

dotenv.config({ path: process.env.DOTENV_CONFIG_PATH || 'backend/.env' });
dotenv.config();

const router = express.Router();

const resend = new Resend(process.env.RESEND_API_KEY);

const sendOtpEmail = async (recipient, otp) => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY must be configured');
  }

  if (!process.env.EMAIL_FROM) {
    throw new Error('EMAIL_FROM must be configured');
  }

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to: [recipient],
    subject: 'DebSoc Account Verification',
    text: `Your DebSoc verification code is ${otp}. It expires in 5 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#202124;max-width:520px">
        <h2 style="margin-bottom:8px">DebSoc Account Verification</h2>
        <p>Your verification code is:</p>

        <p style="font-size:30px;font-weight:700;letter-spacing:8px;margin:20px 0">
          ${otp}
        </p>

        <p>
          This code expires in 5 minutes.
          If you did not request it, you can ignore this email.
        </p>
      </div>
    `
  });

  if (error) {
    console.error('Resend error:', error);
    throw new Error(error.message || 'Failed to send verification email');
  }

  return data;
};
const dispatchOtpEmail = async (recipient, otp) => {
  return await sendOtpEmail(recipient, otp);
};

const sendPasswordResetOtpEmail = async (recipient, otp) => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY must be configured');
  }

  if (!process.env.EMAIL_FROM) {
    throw new Error('EMAIL_FROM must be configured');
  }

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to: [recipient],
    subject: 'DebSoc Password Reset',
    text: `Your DebSoc password reset code is ${otp}. It expires in 5 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#202124;max-width:520px">
        <h2 style="margin-bottom:8px">DebSoc Password Reset</h2>
        <p>Your password reset code is:</p>

        <p style="font-size:30px;font-weight:700;letter-spacing:8px;margin:20px 0">
          ${otp}
        </p>

        <p>
          This code expires in 5 minutes.
          If you did not request a password reset, you can ignore this email.
        </p>
      </div>
    `
  });

  if (error) {
    console.error('Resend error:', error);
    throw new Error(error.message || 'Failed to send password reset email');
  }

  return data;
};


const getMailError = (error) => {
  console.error('Email error:', error);

  return 'Verification email could not be sent. Please try again.';
};

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const TOO_MANY_ATTEMPTS = 'Too many incorrect attempts. Please request a new code.';
const EMAIL_COOLDOWN_MS = 60 * 1000;
const EMAIL_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_EMAILS_PER_WINDOW = 5;
const DEFAULT_EMAIL_DAILY_CAP = 80;
const MAX_FAILED_LOGINS = 10;
const LOGIN_LOCK_MINUTES = 15;
const BCRYPT_ROUNDS = 10;
// Compared against when there is no account or it is locked, so every failed login
// does the same work.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(randomBytes(32).toString('hex'), BCRYPT_ROUNDS);

// Site-wide sends allowed per 24 hours. Resend's free plan stops at 100 a day.
const emailDailyCap = () => {
  const raw = process.env.EMAIL_DAILY_CAP?.trim();
  return raw && /^\d+$/.test(raw) ? Number(raw) : DEFAULT_EMAIL_DAILY_CAP;
};

// Counts a login attempt before the password is compared, so parallel guesses can't
// outrun the counter. The attempt that reaches the limit sets the lock in the same
// statement; a correct password undoes it. Returns undefined if the account is locked.
const claimLoginAttempt = async (userId) => {
  const [claimed] = await prisma.$queryRaw`
    UPDATE "users" SET
      "failed_login_count" = CASE
        WHEN "failed_login_count" + 1 >= ${MAX_FAILED_LOGINS}::int THEN 0
        ELSE "failed_login_count" + 1 END,
      "locked_until" = CASE
        WHEN "failed_login_count" + 1 >= ${MAX_FAILED_LOGINS}::int
        THEN (now() AT TIME ZONE 'UTC') + make_interval(mins => ${LOGIN_LOCK_MINUTES}::int)
        ELSE NULL END
    WHERE "id" = ${userId}
      AND ("locked_until" IS NULL OR "locked_until" <= (now() AT TIME ZONE 'UTC'))
    RETURNING "locked_until" AS "lockedUntil"`;
  return claimed;
};

// Skipped if someone else's failures locked the account while we compared: only the
// lock set by this attempt is undone.
const clearLoginFailures = (userId, claimed) => prisma.user.updateMany({
  where: { id: userId, lockedUntil: claimed.lockedUntil },
  data: { failedLoginCount: 0, lockedUntil: null }
});

// Claims an attempt before comparing, so parallel guesses can't all be compared
// against the code before the counter catches up.
const checkOtpAttempt = async (model, otpRecord, otp) => {
  const [claimed] = await model.updateManyAndReturn({
    where: { id: otpRecord.id, attempts: { lt: MAX_OTP_ATTEMPTS } },
    data: { attempts: { increment: 1 } }
  });
  if (!claimed) return 'locked';

  if (verifyOtpHash(String(otp || '').trim(), claimed.otpHash)) return 'ok';
  if (claimed.attempts < MAX_OTP_ATTEMPTS) return 'wrong';

  await model.deleteMany({ where: { id: otpRecord.id } });
  return 'locked';
};

const DAILY_CAP_ERROR = 'Too many requests right now, please try again later.';
// Waiting on a lock counts toward a transaction's timeout, so allow for a short queue.
const SEND_TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

const isDailyCapReached = async (tx) => {
  const total = await tx.otpEmailSend.count({
    where: { attempted: true, createdAt: { gt: new Date(Date.now() - EMAIL_WINDOW_MS) } }
  });
  if (total < emailDailyCap()) return false;
  console.warn(`[OTP-DAILY-CAP] ${total} send attempts in the last 24h, refusing more.`);
  return true;
};

// Held while checking and claiming a site-wide slot, so the cap can't be overshot.
const lockDailyCap = (tx) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('otp_email_daily_cap', 1))`;

// Reserves one code request for this email, or returns the reason it is refused. The
// advisory locks work across all server instances. Lock order is always email, then
// site-wide, so they can't deadlock.
//
// willSend: claim a site-wide slot now. Without it the cap is only checked, and the
// caller must use claimDailySlot before emailing.
const reserveEmailSend = (email, { willSend }) => prisma.$transaction(async (tx) => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${email}, 0))`;

  const now = Date.now();
  const recent = await tx.otpEmailSend.findMany({
    where: { email, released: false, createdAt: { gt: new Date(now - EMAIL_WINDOW_MS) } },
    orderBy: { createdAt: 'desc' },
    take: MAX_EMAILS_PER_WINDOW
  });

  if (recent.length && now - recent[0].createdAt.getTime() < EMAIL_COOLDOWN_MS) {
    return { error: 'A code was requested recently. Please wait 60 seconds before requesting another.' };
  }
  if (recent.length >= MAX_EMAILS_PER_WINDOW) {
    return { error: 'Too many codes requested for this email. Please try again in 24 hours.' };
  }

  if (willSend) await lockDailyCap(tx);
  if (await isDailyCapReached(tx)) return { error: DAILY_CAP_ERROR };

  const { id } = await tx.otpEmailSend.create({
    data: { email, attempted: willSend, createdAt: new Date(now) }
  });
  return { id };
}, SEND_TX_OPTIONS);

// Claims a site-wide slot for an existing reservation. False means the cap is reached.
const claimDailySlot = (id) => prisma.$transaction(async (tx) => {
  await lockDailyCap(tx);
  if (await isDailyCapReached(tx)) return false;
  await tx.otpEmailSend.update({ where: { id }, data: { attempted: true } });
  return true;
}, SEND_TX_OPTIONS);

// The Resend call failed: let this email retry, but keep counting the attempt site-wide.
const releaseEmailSend = async (id) => {
  try {
    await prisma.otpEmailSend.updateMany({ where: { id }, data: { released: true } });
  } catch (error) {
    console.error('Could not release email send slot:', error);
  }
};

// Resend was never called: forget the reservation entirely.
const cancelEmailSend = async (id) => {
  try {
    await prisma.otpEmailSend.deleteMany({ where: { id } });
  } catch (error) {
    console.error('Could not cancel email send slot:', error);
  }
};

const cleanupExpiredPendingUsers = async () => {
  try {
    await prisma.user.deleteMany({
      where: {
        isVerified: false,
        otps: {
          some: { expiresAt: { lt: new Date() } },
          none: { expiresAt: { gte: new Date() } }
        }
      }
    });
  } catch (error) {
    console.error('Pending user cleanup failed:', error);
  }

  try {
    await prisma.passwordResetOtp.deleteMany({
      where: { expiresAt: { lt: new Date() } }
    });
  } catch (error) {
    console.error('Password reset OTP cleanup failed:', error);
  }
};

const runCleanup = async () => {
  await cleanupExpiredPendingUsers();

  try {
    // Pending signups whose code was deleted by the attempt cap have no OTP left to
    // expire. Limited to the last day so older accounts are never touched.
    await prisma.user.deleteMany({
      where: {
        isVerified: false,
        otps: { none: {} },
        updatedAt: { lt: new Date(Date.now() - OTP_TTL_MS) },
        createdAt: { gt: new Date(Date.now() - EMAIL_WINDOW_MS) }
      }
    });
  } catch (error) {
    console.error('Locked pending user cleanup failed:', error);
  }

  try {
    await prisma.otpEmailSend.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - EMAIL_WINDOW_MS) } }
    });
  } catch (error) {
    console.error('Email send log cleanup failed:', error);
  }
};

// Runs once, just after a code sent now has expired. Do not put this on a repeating timer:
// the database only sleeps when nothing queries it, and a query every minute used up Neon's
// whole monthly allowance.
const scheduleCleanup = () => {
  setTimeout(runCleanup, OTP_TTL_MS + 10 * 1000).unref?.();
};
// Clears whatever was left when the server last stopped.
void runCleanup();

const authCookieOptions = (req) => ({
  ...crossSiteCookieOptions(req),
  httpOnly: true,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/'
});

router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 128 })
], validate, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    // Unknown and locked accounts go through the same query and one compare.
    const claimed = await claimLoginAttempt(user?.id ?? '');
    const isMatch = await bcrypt.compare(password, claimed ? user.passwordHash : DUMMY_PASSWORD_HASH);
    if (!claimed || !isMatch) {
      return res.status(400).json({ error: 'Invalid credentials.' });
    }

    await clearLoginFailures(user.id, claimed);

    if (!user.isVerified) {
      return res.status(403).json({ error: 'Please verify your email before logging in.' });
    }

    const token = createToken(user);
    res.cookie('debsoc_token', token, authCookieOptions(req));
    return res.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Login failed.' });
  }
});

// Session check: the front end calls this to confirm the cookie is still valid
// (localStorage alone can outlive the 7-day cookie).
router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, username: true, displayName: true, email: true, role: true }
    });
    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists.' });
    }
    res.set('Cache-Control', 'no-store');
    return res.json({ user });
  } catch (error) {
    console.error('Session check error:', error);
    return res.status(500).json({ error: 'Could not verify session.' });
  }
});

router.post('/register', [
  body('displayName').isString().trim().isLength({ min: 2, max: 100 }),
  body('username').isString().trim().matches(/^[a-zA-Z0-9_.-]{3,32}$/),
  body('email').isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 128 })
], validate, async (req, res) => {
  const { displayName, username, email, password } = req.body;
  let sendId;

  try {
    if (!displayName || !username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const trimmedUsername = String(username).trim();
    const trimmedDisplayName = String(displayName).trim();

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          { username: trimmedUsername }
        ]
      }
    });

    // Existing account
    if (existingUser) {
      // Fully registered account
      if (existingUser.isVerified) {
        return res.status(400).json({ error: 'User already exists.' });
      }

      // Pending account:
      // allow the user to register again with the same email.
      // But don't allow them to steal/change an already-pending username.
      if (
        existingUser.email !== normalizedEmail &&
        existingUser.username === trimmedUsername
      ) {
        return res.status(400).json({
          error: 'Username is already pending verification.'
        });
      }

      if (
        existingUser.email === normalizedEmail &&
        existingUser.username !== trimmedUsername
      ) {
        return res.status(400).json({
          error: 'An account with this email is already pending verification. Please use the same username or wait for it to expire.'
        });
      }
    }

    const reservation = await reserveEmailSend(normalizedEmail, { willSend: true });
    if (reservation.error) {
      return res.status(429).json({ error: reservation.error });
    }
    sendId = reservation.id;

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const otp = generateOtp(6);
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    const { user, otpRecord } = await prisma.$transaction(async (tx) => {
      const record = existingUser
        ? await tx.user.update({
            where: { id: existingUser.id },
            data: {
              displayName: trimmedDisplayName,
              passwordHash
            }
          })
        : await tx.user.create({
            data: {
              displayName: trimmedDisplayName,
              username: trimmedUsername,
              email: normalizedEmail,
              passwordHash,
              isVerified: false
            }
          });

      // Remove previous OTPs first
      await tx.otpVerification.deleteMany({
        where: { userId: record.id }
      });

      const newOtpRecord = await tx.otpVerification.create({
        data: {
          userId: record.id,
          otpHash,
          expiresAt
        }
      });

      return {
        user: record,
        otpRecord: newOtpRecord
      };
    });

    scheduleCleanup();

    // From here Resend has been called, so the attempt stays counted.
    sendId = undefined;
    try {
      await sendOtpEmail(normalizedEmail, otp);
    } catch (emailError) {
      console.error(
        `OTP email dispatch failed for ${normalizedEmail}:`,
        emailError
      );

      await releaseEmailSend(reservation.id);

      // IMPORTANT:
      // Email failed, so remove the temporary account and its OTP.
      if (!user.isVerified) {
        await prisma.$transaction([
          prisma.otpVerification.deleteMany({
            where: { userId: user.id }
          }),
          prisma.user.delete({
            where: { id: user.id }
          })
        ]);
      }

      return res.status(503).json({
        error: getMailError(emailError)
      });
    }

    return res.status(200).json({
      message: 'OTP sent to your email.'
    });

  } catch (error) {
    console.error('Register error:', error);
    if (sendId) await cancelEmailSend(sendId);

    if (error?.code === 'P2002') {
      return res.status(409).json({
        error: 'Username or email is already in use.'
      });
    }

    return res.status(500).json({
      error: 'Failed to dispatch verification email.'
    });
  }
});

router.post('/verify-otp', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isString().matches(/^\d{6}$/)
], validate, async (req, res) => {
  const { email, otp } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  try {
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user) {
      return res.status(400).json({ error: 'No OTP request found for this email. Please request a new one.' });
    }

    if (user.isVerified) {
      return res.status(400).json({ error: 'Account already verified. Please log in.' });
    }

    const otpRecord = await prisma.otpVerification.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });

    if (!otpRecord) {
      return res.status(400).json({ error: 'No OTP request found for this email. Please request a new one.' });
    }

    if (Date.now() > otpRecord.expiresAt.getTime()) {
      await prisma.user.delete({ where: { id: user.id } });
      return res.status(400).json({ error: 'OTP has expired. Please register again.' });
    }

    const result = await checkOtpAttempt(prisma.otpVerification, otpRecord, otp);
    if (result === 'locked') {
      return res.status(400).json({ error: TOO_MANY_ATTEMPTS });
    }
    if (result === 'wrong') {
      return res.status(400).json({ error: 'Incorrect OTP code.' });
    }

    const verifiedUser = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: user.id },
        data: { isVerified: true }
      });
      await tx.otpVerification.deleteMany({ where: { userId: user.id } });
      return updated;
    });

    const token = createToken(verifiedUser);
    res.cookie('debsoc_token', token, authCookieOptions(req));
    return res.status(200).json({
      message: 'Account successfully verified!',
      user: {
        id: verifiedUser.id,
        email: verifiedUser.email,
        username: verifiedUser.username,
        displayName: verifiedUser.displayName,
        role: verifiedUser.role
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({ error: 'Could not complete registration in database.' });
  }
});

const issuePasswordReset = async (userId, email, sendId) => {
  if (!(await claimDailySlot(sendId))) {
    throw new Error('Daily email cap reached');
  }

  const otp = generateOtp(6);

  await prisma.$transaction([
    prisma.passwordResetOtp.deleteMany({ where: { userId } }),
    prisma.passwordResetOtp.create({
      data: { userId, otpHash: hashOtp(otp), expiresAt: new Date(Date.now() + OTP_TTL_MS) }
    })
  ]);
  scheduleCleanup();

  await sendPasswordResetOtpEmail(email, otp);
};

router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail()
], validate, async (req, res) => {
  try {
    const { email } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    // Throttle before looking at the user, so known and unknown emails get the same 429s.
    const reservation = await reserveEmailSend(normalizedEmail, { willSend: false });
    if (reservation.error) {
      return res.status(429).json({ error: reservation.error });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    // The account-only work (DB writes, Resend call) runs after the response, so neither
    // its duration nor its failures reveal whether the account exists.
    res.status(200).json({ message: 'If an account exists for this email, a code has been sent.' });

    if (user) {
      void issuePasswordReset(user.id, normalizedEmail, reservation.id).catch((error) => {
        console.error(`[OTP-SEND-FAILED] password reset for ${normalizedEmail}:`, error);
      });
    }
    return;
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ error: 'Failed to process request.' });
  }
});

router.post('/verify-reset-otp', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isString().matches(/^\d{6}$/)
], validate, async (req, res) => {
  try {
    const { email, otp } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    const otpRecord = await prisma.passwordResetOtp.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });

    if (!otpRecord) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    if (Date.now() > otpRecord.expiresAt.getTime()) {
      await prisma.passwordResetOtp.deleteMany({ where: { userId: user.id } });
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    const result = await checkOtpAttempt(prisma.passwordResetOtp, otpRecord, otp);
    if (result === 'locked') {
      return res.status(400).json({ error: TOO_MANY_ATTEMPTS });
    }
    if (result === 'wrong') {
      return res.status(400).json({ error: 'Incorrect OTP code.' });
    }

    // A correct code here isn't a failed guess: give the attempt back for reset-password.
    await prisma.passwordResetOtp.updateMany({
      where: { id: otpRecord.id, attempts: { gt: 0 } },
      data: { attempts: { decrement: 1 } }
    });

    return res.status(200).json({ message: 'OTP verified. You can now reset your password.' });
  } catch (error) {
    console.error('Verify reset OTP error:', error);
    return res.status(500).json({ error: 'Could not verify OTP.' });
  }
});

router.post('/reset-password', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isString().matches(/^\d{6}$/),
  body('newPassword').isString().isLength({ min: 8, max: 128 })
], validate, async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    const otpRecord = await prisma.passwordResetOtp.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });

    if (!otpRecord) {
      return res.status(400).json({ error: 'Invalid or expired OTP.' });
    }

    if (Date.now() > otpRecord.expiresAt.getTime()) {
      await prisma.passwordResetOtp.deleteMany({ where: { userId: user.id } });
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    const result = await checkOtpAttempt(prisma.passwordResetOtp, otpRecord, otp);
    if (result === 'locked') {
      return res.status(400).json({ error: TOO_MANY_ATTEMPTS });
    }
    if (result === 'wrong') {
      return res.status(400).json({ error: 'Incorrect OTP code.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash, failedLoginCount: 0, lockedUntil: null } }),
      prisma.passwordResetOtp.deleteMany({ where: { userId: user.id } })
    ]);

    return res.status(200).json({ message: 'Password reset successfully. You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ error: 'Failed to reset password.' });
  }
});

router.post('/logout', (req, res) => {
  const cookieOptions = { ...crossSiteCookieOptions(req), path: '/' };
  res.clearCookie('debsoc_token', { ...cookieOptions, httpOnly: true });
  res.clearCookie('csrf_token', { ...cookieOptions, httpOnly: false });
  return res.json({ message: 'Logged out successfully.' });
});

export default router;