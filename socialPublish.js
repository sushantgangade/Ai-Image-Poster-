import { META_CONFIG } from './config'

const BASE = `https://graph.facebook.com/${META_CONFIG.GRAPH_API_VERSION}`;

async function graphPost(path, body) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body).toString(),
    });
  } catch (err) {
    throw new Error('Network request failed while contacting Meta.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    throw new Error(json?.error?.message || `Request to ${path} failed (HTTP ${res.status}).`);
  }
  return json;
}

async function graphGet(path, params = {}) {
  const query = new URLSearchParams(params).toString();
  let res;
  try {
    res = await fetch(`${BASE}${path}?${query}`);
  } catch (err) {
    throw new Error('Network request failed while contacting Meta.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    throw new Error(json?.error?.message || `Request to ${path} failed (HTTP ${res.status}).`);
  }
  return json;
}

function assertConfigured(fields, label) {
  for (const value of fields) {
    if (!value || value.startsWith('PASTE_')) {
      throw new Error(`${label} is not configured yet. See README.md for setup steps.`);
    }
  }
}

async function publishToFacebook(imageUrl, caption) {
  const { FACEBOOK_PAGE_ID, PAGE_ACCESS_TOKEN } = META_CONFIG;
  assertConfigured([FACEBOOK_PAGE_ID, PAGE_ACCESS_TOKEN], 'Facebook');

  return graphPost(`/${FACEBOOK_PAGE_ID}/photos`, {
    url: imageUrl,
    caption,
    access_token: PAGE_ACCESS_TOKEN,
  });
}

async function publishToInstagram(imageUrl, caption) {
  const { INSTAGRAM_BUSINESS_ACCOUNT_ID, PAGE_ACCESS_TOKEN } = META_CONFIG;
  assertConfigured([INSTAGRAM_BUSINESS_ACCOUNT_ID, PAGE_ACCESS_TOKEN], 'Instagram');


  const container = await graphPost(`/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media`, {
    image_url: imageUrl,
    caption,
    access_token: PAGE_ACCESS_TOKEN,
  });


  const creationId = container.id;
  let status = 'IN_PROGRESS';
  let attempts = 0;
  while (status === 'IN_PROGRESS' && attempts < 15) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const statusRes = await graphGet(`/${creationId}`, {
      fields: 'status_code',
      access_token: PAGE_ACCESS_TOKEN,
    });
    status = statusRes.status_code;
    attempts += 1;
  }
  if (status !== 'FINISHED') {
    throw new Error(`Instagram never finished processing the image (status: ${status}).`);
  }


  return graphPost(`/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media_publish`, {
    creation_id: creationId,
    access_token: PAGE_ACCESS_TOKEN,
  });
}


export async function publishToBoth(imageUrl, caption) {
  const errors = {};
  const results = {};

  await Promise.allSettled([
    publishToFacebook(imageUrl, caption)
      .then((r) => { results.facebook = r; })
      .catch((e) => { errors.facebook = e.message; }),
    publishToInstagram(imageUrl, caption)
      .then((r) => { results.instagram = r; })
      .catch((e) => { errors.instagram = e.message; }),
  ]);

  return { results, errors };
}
