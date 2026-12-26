// Lê o ditado com o Claude. A chave da API fica só aqui, nos segredos do Supabase.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Só atende quem entrou no app: o próprio Supabase confirma a sessão.
async function logada(req: Request) {
  const authorization = req.headers.get('Authorization') ?? '', apikey = req.headers.get('apikey') ?? '';
  if (!authorization || !apikey) return false;
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, { headers: { Authorization: authorization, apikey } });
  return r.ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!(await logada(req))) return json({ code: 'not_granted' }, 401);
  const { pedido } = await req.json().catch(() => ({}));
  if (typeof pedido !== 'string' || !pedido || pedido.length > 60000) return json({ code: 'bad_request' }, 400);

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') ?? '',
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: Deno.env.get('MODELO') ?? 'claude-sonnet-5-6',
      max_tokens: 8000,
      messages: [{ role: 'user', content: pedido }],
    }),
  });
  if (!r.ok) {
    console.error('API do Claude', r.status, await r.text());
    return json({ code: r.status === 429 ? 'rate_limited' : 'server_unavailable' }, 502);
  }
  const m = await r.json();
  const texto = m.content.filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
  return json({ texto });
});
