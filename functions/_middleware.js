export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // Fail yang pembeli/pelawat baru kena boleh buka tanpa login
  const publicPaths = [
    "/favicon.ico",
    "/icon-192.png",
    "/icon-512.png",
    "/manifest.webmanifest",
    "/sw.js",
    "/bayar.html",
    "/daftar-agen.html",
    "/googlee95f64e97307fd2.html"
  ];

  if (publicPaths.includes(url.pathname)) return next();

  // Page login
  if (url.pathname === "/__gate/login" && request.method === "GET") {
    return new Response(loginPage(), {
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  }

  // Proses password
  if (url.pathname === "/__gate/login" && request.method === "POST") {
    const form = await request.formData();
    const password = form.get("password");

    if (password === env.GATE_PASSWORD) {
      const token = await signToken(env.GATE_SECRET);
      return new Response(null, {
        status: 302,
        headers: {
          "Location": "/",
          "Set-Cookie": `mi_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${7 * 24 * 3600}`
        }
      });
    }

    return new Response(loginPage("Kod akses salah. Cuba lagi."), {
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  }

  // Semak cookie
  const cookie = request.headers.get("Cookie") || "";
  const session = cookie.split(";").map(c => c.trim()).find(c => c.startsWith("mi_session="));
  const token = session ? session.slice("mi_session=".length) : null;

  if (token && await verifyToken(token, env.GATE_SECRET)) {
    return next();
  }

  return new Response(null, {
    status: 302,
    headers: { "Location": "/__gate/login" }
  });
}

async function signToken(secret) {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const data = new TextEncoder().encode(String(exp));
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, data);
  const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return `${exp}.${b64}`;
}

async function verifyToken(token, secret) {
  const [expStr, sigB64] = token.split(".");
  const exp = Number(expStr);
  if (!exp || Date.now() > exp) return false;

  const data = new TextEncoder().encode(String(exp));
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["verify"]
  );
  const sig = Uint8Array.from(atob(sigB64), c => c.charCodeAt(0));
  return crypto.subtle.verify("HMAC", key, sig, data);
}

function loginPage(msg = "") {
  return `<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MyIlmu — Log Masuk</title></head>
<body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#060f0a;color:#eef6f0">
  <form method="POST" action="/__gate/login" style="background:#0d1d14;padding:28px;border-radius:18px;width:min(92%,380px);border:1px solid #1f3829">
    <div style="font-weight:850;letter-spacing:-.04em;font-size:1.3rem">My<span style="color:#3fd08f">Ilmu</span></div>
    <p style="color:#9fb7a8;font-size:.9rem;margin:8px 0 16px">Masukkan kod akses untuk membuka aplikasi.</p>
    <input name="password" type="password" placeholder="Kod akses" required autofocus style="width:100%;padding:12px;border-radius:10px;border:1px solid #1f3829;background:#060f0a;color:#eef6f0;font:inherit;box-sizing:border-box">
    <button style="width:100%;padding:13px;margin-top:10px;border:0;border-radius:10px;background:#147a4b;color:#fff;font:800 1rem system-ui;cursor:pointer">Buka MyIlmu</button>
    ${msg ? `<p style="color:#ff8177;font-size:.85rem;margin-top:10px">${msg}</p>` : ""}
    <p style="color:#9fb7a8;font-size:.78rem;margin-top:14px;text-align:center">Dilarang menjual semula atau mengedarkan.</p>
  </form>
</body></html>`;
}
