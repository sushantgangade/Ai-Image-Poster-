# AI Image Poster (Expo / React Native, Android)

Generate an image from a text prompt and publish it directly to a Facebook
Page and a linked Instagram professional account — no share sheet, no
handing off to another app.

## Run it

```
npm install
npx expo start --android
```

Works in Expo Go, since nothing here needs a custom native module — all
posting happens over plain HTTPS calls to the Meta Graph API.

## Image generation

Uses [Pollinations.ai](https://pollinations.ai) — free, no signup, no API
key. A GET to `https://image.pollinations.ai/prompt/<text>` returns the
rendered image directly at that URL. That URL is also what gets handed to
Meta later (see below), so there's no separate "upload the image somewhere"
step.

If you'd rather use something else (Stability AI, Hugging Face Inference
API, etc.), swap the implementation in `src/api/imageGeneration.js` — just
keep returning a **publicly reachable URL**, since that's a hard requirement
downstream.

## Why direct posting is the hard part — and how it actually works

There is no "just post to Instagram/Facebook" endpoint you can call with a
username/password. Meta only allows programmatic posting through the
**Graph API**, and only for business-connected accounts. Concretely:

- **Instagram** will only accept posts via API for a **Professional
  (Business or Creator) account**, and that account must be **linked to a
  Facebook Page**. Personal Instagram accounts cannot be posted to via API
  at all, by anyone, for any app.
- **Instagram's endpoint requires a public image URL** (`image_url`), not a
  raw file upload from the device. This is why the image generator above
  returns a hosted URL instead of raw bytes.
- Both platforms require an **access token** scoped to your Page/app, which
  Meta only issues after you set up a Developer app and (for anything beyond
  testing) pass App Review.

### One-time setup (do this once, in a browser)

1. **Create a Meta Developer account** at developers.facebook.com and
   create a new app, type **Business**.
2. **Create or use a Facebook Page** you administer.
3. **Convert your Instagram account to Professional** (Business or
   Creator) in the Instagram app, then **connect it to the Facebook Page**
   above (Instagram Settings → Account → Linked Accounts, or via the Page's
   Settings → Linked Accounts).
4. In your Meta app's dashboard, add the **Instagram Graph API** product.
5. Get a **User Access Token** with these scopes via Graph API Explorer (or
   a proper OAuth login flow):
   `pages_show_list, pages_read_engagement, pages_manage_posts, instagram_basic, instagram_content_publish, business_management`
6. Call `GET /me/accounts` with that user token to get your **Page Access
   Token** and **Page ID**.
7. Exchange it for a **long-lived token** (~60 days) so the app doesn't
   break every hour:
   `GET /oauth/access_token?grant_type=fb_exchange_token&client_id=<APP_ID>&client_secret=<APP_SECRET>&fb_exchange_token=<SHORT_LIVED_TOKEN>`
8. Get your **Instagram Business Account ID**:
   `GET /<PAGE_ID>?fields=instagram_business_account&access_token=<PAGE_TOKEN>`
9. Paste the three values into `src/config.js`:
   `PAGE_ACCESS_TOKEN`, `FACEBOOK_PAGE_ID`, `INSTAGRAM_BUSINESS_ACCOUNT_ID`.

While your app is in **Development Mode**, this works immediately for
accounts listed as Admins/Editors/Testers in App Roles — good enough for
personal use or a demo. To post on behalf of *other* people's Pages/IG
accounts, `pages_manage_posts` and `instagram_content_publish` are
**restricted permissions**: you'd need to submit App Review (with a
screencast of the exact flow) and complete **Business Verification**.

### What the app actually calls at runtime

- **Facebook:** `POST /<PAGE_ID>/photos` with `url` + `caption` — a single
  call, published immediately.
- **Instagram:** three calls —
  1. `POST /<IG_ID>/media` with `image_url` + `caption` → returns a
     container id.
  2. Poll `GET /<container_id>?fields=status_code` until `FINISHED`
     (Instagram fetches/processes the image asynchronously).
  3. `POST /<IG_ID>/media_publish` with that container id → goes live.

Both run in parallel and are reported independently, so if Instagram fails
but Facebook succeeds (or vice versa), you see exactly which one and why.

### Real limits worth knowing about

- **Rate limit:** Instagram caps you at **25 published posts per rolling
  24 hours** per account.
- **Token expiry:** long-lived Page tokens last ~60 days, then need
  re-issuing via step 7.
- **Security:** this app stores the Page Access Token directly in client
  config for simplicity ("post directly from inside the app" as specified).
  For anything you'd ship publicly, put the token behind your own backend
  instead — a token bundled in an APK can be extracted.
- **Content restrictions:** Meta's automated review can reject images (spam
  patterns, certain content categories); a rejection surfaces here as an
  Instagram/Facebook API error, not a generic failure.

## Files

```
App.js                        UI + state machine (generate → display → post)
src/config.js                 Paste your Page/IG credentials here
src/api/imageGeneration.js    Pollinations.ai call
src/api/socialPublish.js      Graph API calls for Facebook + Instagram
```
