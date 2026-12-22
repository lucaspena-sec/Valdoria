// fotos.js — achica una foto ANTES de subirla: una de celular pesa de 1 a 5 MB y así queda en unos 100 KB, sin que se note en pantalla.
// fotoChica(archivo, lado máximo) → {blob, ext}. Las que tienen partes transparentes van en WebP (o PNG si el navegador no sabe WebP);
// los GIF no se tocan (perderían la animación). Lo usan Catálogo, Criaturas y Mercaderes (setup: ninguno).
async function fotoChica(f, max = 800) {
  if (/gif/i.test(f.type)) return { blob: f, ext: 'gif' };
  let b; try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }) }
  catch (e) { b = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No pude leer esa foto: probá con una JPG o PNG.')); i.src = URL.createObjectURL(f) }) }
  const W = b.width || b.naturalWidth, H = b.height || b.naturalHeight; if (!W || !H) throw new Error("No pude leer esa foto: probá con una JPG o PNG.");
  const r = Math.min(1, max / Math.max(W, H)), w = Math.max(1, Math.round(W * r)), h = Math.max(1, Math.round(H * r));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(b, 0, 0, w, h);
  let tr = false; if (!/jpe?g/i.test(f.type)) { const d = x.getImageData(0, 0, w, h).data; for (let i = 3; i < d.length; i += 28) if (d[i] < 250) { tr = true; break } }
  const s = await new Promise(ok => c.toBlob(ok, tr ? 'image/webp' : 'image/jpeg', .85));
  if (!s) throw new Error('No se pudo achicar la foto.');
  if (r === 1 && s.size >= f.size && /^image\/(jpeg|png|webp)$/.test(f.type)) return { blob: f, ext: f.type.slice(6).replace('jpeg', 'jpg') };   // ya era chica: va como está
  return { blob: s, ext: s.type.slice(6).replace('jpeg', 'jpg') };
}
// sube una foto ya achicada al bucket "items" y devuelve su dirección. pre = comienzo del nombre ('cr-' en criaturas)
async function fotoSubir(f, pre = '') {
  const p = await fotoChica(f); if (p.blob.size > 2e6) throw new Error('La foto pesa más de 2 MB.');
  const n = pre + Date.now() + '-' + f.name.toLowerCase().replace(/\.[^.]*$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').slice(0, 40) + '.' + p.ext, b = sb.storage.from('items');
  const { error } = await b.upload(n, p.blob, { contentType: p.blob.type }); if (error) throw error;
  return b.getPublicUrl(n).data.publicUrl;
}
