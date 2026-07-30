
// export async function generateImage(prompt) {
//   const trimmed = (prompt || '').trim();
//   if (!trimmed) {
//     throw new Error('Please enter a prompt first.');
//   }

//   const encoded = encodeURIComponent(trimmed);
//   // A random seed avoids the CDN handing back a cached image for a prompt
//   // that was already requested (by anyone, not just this app).
//   const seed = Date.now();
//   const url = `https://image.pollinations.ai/prompt/${encoded}?width=1024&height=1024&nologo=true&seed=${seed}`;
//   console.log(url)
//   let response;
//   try {
//     response = await fetch(url);
//   } catch (err) {
//     throw new Error('Could not reach the image service. Check your connection and try again.');
//   }

//   if (!response.ok) {
//     throw new Error(`Image generation failed (HTTP ${response.status}). Try a different prompt.`);
//   }

//   const contentType = response.headers.get('content-type') || '';
//   if (!contentType.startsWith('image/')) {

//     throw new Error('The image service did not return an image. Please try again.');
//   }

//   return url;
// }

export async function generateImage(prompt) {
  const trimmed = prompt.trim();

  if (!trimmed) {
    throw new Error("Please enter a prompt.");
  }

  const seed = Math.floor(Math.random() * 2147483647);

  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    trimmed
  )}?width=1024&height=1024&nologo=true&seed=${seed}`;

  console.log(url);

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error);
  }

  return url;
}
