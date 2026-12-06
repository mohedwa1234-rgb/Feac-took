import bcrypt from 'bcryptjs';
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import { storage } from './storage';

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
}

export async function comparePasswords(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

export function setupAuth(passport: passport.PassportStatic) {
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) {
          return done(null, false, { message: 'اسم المستخدم غير صحيح' });
        }
        const isValid = await comparePasswords(password, user.password);
        if (!isValid) {
          return done(null, false, { message: 'كلمة المرور غير صحيحة' });
        }
        if (!user.isActive) {
          return done(null, false, { message: 'الحساب معطل' });
        }
        await storage.updateUser(user.id, { lastLogin: new Date() });
        return done(null, user);
      } catch (error) {
        return done(error);
      }
    })
  );

  // الدخول عبر فيسبوك — يفعّل فقط عند ضبط مفاتيح تطبيق فيسبوك
  if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
    passport.use(
      new FacebookStrategy(
        {
          clientID: process.env.FACEBOOK_APP_ID,
          clientSecret: process.env.FACEBOOK_APP_SECRET,
          callbackURL:
            process.env.FACEBOOK_CALLBACK_URL ||
            'https://facetok.onrender.com/api/auth/facebook/callback',
          profileFields: ['id', 'emails', 'name', 'displayName', 'photos'],
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const facebookId = profile.id;
            const email = profile.emails?.[0]?.value;
            // 1) حساب مربوط بفيسبوك من قبل؟ دخول مباشر لنفس الحساب
            const linked = await storage.getUserByFacebookId(facebookId);
            if (linked) return done(null, linked);
            // 2) نفس الإيميل؟ اربط فيسبوك بالحساب الموجود (نفس الحساب، مش حساب جديد)
            if (email) {
              const byEmail = await storage.getUserByEmail(email);
              if (byEmail) {
                const updated = await storage.updateUser(byEmail.id, { facebookId });
                return done(null, updated);
              }
            }
            // 3) حساب جديد من بروفايل فيسبوك
            const username = `fb_${facebookId}`;
            const user = await storage.createUser({
              username,
              email: email || `${username}@facebook.local`,
              password: await hashPassword(facebookId + Date.now() + Math.random()),
              fullName: profile.displayName || username,
              facebookId,
            });
            return done(null, user);
          } catch (error) {
            return done(error as Error);
          }
        }
      )
    );
  }
}

export function authenticateToken(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: 'غير مصرح، الرجاء تسجيل الدخول' });
}

export function isAdmin(req: any, res: any, next: any) {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  res.status(403).json({ message: 'غير مصرح، صلاحيات مسؤول مطلوبة' });
}