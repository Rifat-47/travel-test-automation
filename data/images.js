// Picture files for the profile picture, drawn in the browser so they are real images.

/** A 40×40 picture of this type (image/png, image/jpeg or image/webp), as a file to choose. */
export async function picture(page, mimeType = 'image/png') {
  const dataUrl = await page.evaluate((type) => {
    const canvas = globalThis.document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 40;
    const context = canvas.getContext('2d');
    context.fillStyle = '#0d9488';
    context.fillRect(0, 0, 40, 40);
    return canvas.toDataURL(type, 0.9);
  }, mimeType);
  const extension = mimeType.split('/')[1].replace('jpeg', 'jpg');
  return {
    name: `avatar.${extension}`,
    mimeType,
    buffer: Buffer.from(dataUrl.split(',')[1], 'base64'),
  };
}

/** A 1×1 GIF, a type the site does not take. */
export const GIF = {
  name: 'avatar.gif',
  mimeType: 'image/gif',
  buffer: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
};

/** A PNG file of this many megabytes, too big for the site. */
export const pngOfMegabytes = (megabytes) => ({
  name: 'big.png',
  mimeType: 'image/png',
  buffer: Buffer.alloc(megabytes * 1024 * 1024, 1),
});
