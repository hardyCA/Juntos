function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeGuestName(pParam, slugParam) {
  try {
    if (pParam && typeof pParam === "string") {
      const json = Buffer.from(pParam, "base64url").toString("utf8");
      const parsed = JSON.parse(json);
      if (parsed && typeof parsed.n === "string" && parsed.n.trim()) {
        return parsed.n.trim();
      }
    }
  } catch {
    // ignore invalid token
  }

  if (
    slugParam &&
    typeof slugParam === "string" &&
    slugParam.toLowerCase() !== "invitar"
  ) {
    try {
      const decoded = decodeURIComponent(slugParam)
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim();
      if (decoded) return decoded;
    } catch {
      // ignore
    }
  }

  return "";
}

export default async function handler(req, res) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "juntos-bay-one.vercel.app";
  const origin = `${proto}://${host}`;

  const pParam = Array.isArray(req.query?.p) ? req.query.p[0] : req.query?.p;
  const slugParam = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug;
  const isInviter = typeof slugParam === "string" && slugParam.toLowerCase() === "invitar";

  const guestName = decodeGuestName(pParam, slugParam);

  let title = "💍 Helen & Hardy — ¡Nos Casamos!";
  let description =
    "Con la bendición de Dios y nuestros padres, te invitamos a celebrar nuestra boda el 5 de Diciembre de 2026. ¡Toca para abrir tu invitación!";

  if (isInviter) {
    title = "💍 Helen & Hardy — Crear Invitación";
    description = "Generador de invitaciones personalizadas para la boda de Helen & Hardy (5 de Diciembre 2026).";
  } else if (guestName) {
    title = `💍 Invitación para ${guestName} — Helen & Hardy`;
    description =
      "Con mucho cariño te invitamos a celebrar nuestra boda este 5 de Diciembre de 2026. ¡Toca para abrir tu invitación!";
  }

  let canonicalUrl = `${origin}/boda`;
  if (slugParam) {
    canonicalUrl = `${origin}/boda/${encodeURIComponent(slugParam)}`;
  } else if (pParam) {
    canonicalUrl = `${origin}/boda?p=${encodeURIComponent(pParam)}`;
  }

  const imageUrl = `${origin}/boda/og-pareja.jpg?v=2`;

  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeUrl = escapeHtml(canonicalUrl);
  const safeImage = escapeHtml(imageUrl);

  const ogTags = `
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="es_ES" />
    <meta property="og:site_name" content="Boda Helen &amp; Hardy" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:secure_url" content="${safeImage}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="800" />
    <meta property="og:image:height" content="800" />
    <meta property="og:image:alt" content="Helen y Hardy — Invitación de Boda" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />`;

  try {
    const htmlResponse = await fetch(`${origin}/index.html`, {
      headers: { "x-boda-og-fetch": "1" },
    });

    if (!htmlResponse.ok) {
      throw new Error(`Failed to fetch index.html: ${htmlResponse.status}`);
    }

    let html = await htmlResponse.text();

    html = html
      .replace(/<link\s+rel="manifest"[^>]*>\s*/i, "")
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>${ogTags}`)
      .replace(
        /<meta\s+name="description"[^>]*>/i,
        `<meta name="description" content="${safeDesc}" />`
      )
      .replace(
        /<meta\s+name="theme-color"[^>]*>/i,
        `<meta name="theme-color" content="#FAF5EC" />`
      )
      .replace(
        /<meta\s+name="apple-mobile-web-app-title"[^>]*>/i,
        `<meta name="apple-mobile-web-app-title" content="Helen &amp; Hardy" />`
      )
      .replace(
        /<link\s+rel="icon"[^>]*>/i,
        `<link rel="icon" type="image/jpeg" href="/boda/og-pareja.jpg?v=2" />`
      )
      .replace(
        /<link\s+rel="apple-touch-icon"[^>]*>/i,
        `<link rel="apple-touch-icon" href="/boda/og-pareja.jpg?v=2" />`
      );

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return res.status(200).send(html);
  } catch {
    const fallbackHtml = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <link rel="icon" type="image/jpeg" href="${safeImage}" />${ogTags}
  </head>
  <body></body>
</html>`;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(fallbackHtml);
  }
}
