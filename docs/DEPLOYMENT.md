# Deployment Guide

## Current Live Deployment

- **Firebase Project:** `menumedia-6` (Spark free plan — no Blaze upgrade required)
- **Hosting Site:** `menumedia`
- **Live URL:** https://menumedia.web.app/
- **QR Base URL:** `VITE_PUBLIC_APP_URL=https://menumedia.web.app`
- **Image Storage:** `inline` (auto-compressed WebP/JPEG data URLs, 100% free) + optional direct URLs + optional Cloudinary Free CDN (`25 GB/mo`, no card)

## 1. Firebase Project Setup

1. Create a project at https://console.firebase.google.com/ (Spark free tier works for MVP).
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Create **Cloud Firestore** database (choose a region close to your users, e.g. `asia-south1` for India).
4. Enable **Firebase Storage**.
5. Register a **Web App** in Project Settings and copy the config values into `.env` (see `.env.example`).

## 2. Deploy Security Rules & Indexes

```bash
npm install -g firebase-tools
firebase login
cp .firebaserc.example .firebaserc   # set your real project ID
firebase deploy --only firestore:rules,firestore:indexes,storage:rules
```

## 3. Configure Production QR Base URL

Before generating any QR code meant for printing, set `VITE_PUBLIC_APP_URL` in your hosting environment to your real production domain (e.g. `https://menumedia.yourdomain.com`).

Never print QR codes pointing to `localhost` or temporary preview URLs.

## 4. Deploy Frontend (Firebase Hosting or Cloudflare Pages)

### Option A: Firebase Hosting
```bash
npm run build
firebase deploy --only hosting
```

### Option B: Cloudflare Pages
- Build command: `npm run build`
- Build output directory: `dist`
- Add all `VITE_FIREBASE_*` and `VITE_PUBLIC_APP_URL` environment variables in Cloudflare Pages project settings.

## 5. Granting Superadmin Claim (Trusted Admin Script Only)

Never grant superadmin from client code. Use Firebase Admin SDK in a secure environment:

```js
await admin.auth().setCustomUserClaims(uid, { superadmin: true });
```

## 6. Post-Deploy Verification Checklist

- [ ] Register a new account and verify unique Registration ID is issued.
- [ ] Sign out and sign back in using the Registration ID.
- [ ] Create restaurant + two menus with categories and dishes.
- [ ] Publish & activate Menu 1 only; confirm Menu 2 (draft) is not publicly readable.
- [ ] Generate permanent QR, scan from Android & iPhone cameras.
- [ ] Change a dish price → refresh same QR URL → confirm updated price appears.
- [ ] Deactivate Menu 1 → confirm friendly unavailable message appears (no draft leak).
- [ ] Reactivate Menu 1 → confirm the exact same QR URL works again.
- [ ] Test "Install App" PWA prompt on Chrome/Android/Desktop.
