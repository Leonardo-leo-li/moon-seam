// Only carry two integer controls between pages. No image or box data in URLs.
function readPreset(hash) {
  const match = /^#pad=(\d{1,2})&extra=(\d{1,2})$/.exec(hash);
  if (!match || +match[1] > 50 || +match[2] > 20) return null;
  return { pad: +match[1], extra: +match[2] };
}

function presetLink(pad, extra) {
  return '#pad=' + pad + '&extra=' + extra;
}
