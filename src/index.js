// Recibe los mails de la lista de espera y los guarda en D1. El resto lo sirven los archivos de public/.
const MAX_EMAIL_LENGTH = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isWaitlistRequest = url.pathname === '/api/waitlist';
    if (!isWaitlistRequest) {
      return env.ASSETS.fetch(request);
    }

    const isPostRequest = request.method === 'POST';
    if (!isPostRequest) {
      return Response.json({ error: 'method_not_allowed' }, { status: 405, headers: { Allow: 'POST' } });
    }

    return saveWaitlistEmailInDatabase(request, env);
  },
};


async function saveWaitlistEmailInDatabase(request, env) {
  const formData = await request.formData();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const trapFieldValue = String(formData.get('website') ?? '');

  // Una persona no ve el campo trampa; un robot lo completa. Al robot se le contesta igual, sin guardar nada.
  const isFilledByBot = trapFieldValue !== '';
  if (isFilledByBot) {
    return Response.json({ saved: true });
  }

  const isEmailTooLong = email.length > MAX_EMAIL_LENGTH;
  const hasEmailShape = EMAIL_PATTERN.test(email);
  if (!hasEmailShape || isEmailTooLong) {
    return Response.json({ error: 'invalid_email', received: email }, { status: 422 });
  }

  // Si ya estaba anotado, queda como estaba.
  await env.DB.prepare('INSERT INTO waitlist_emails (email) VALUES (?) ON CONFLICT (email) DO NOTHING')
    .bind(email)
    .run();

  return Response.json({ saved: true });
}
