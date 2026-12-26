// Lê uma planilha do Google aberta por link e devolve em CSV.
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
  const { id, aba } = await req.json().catch(() => ({}));
  if (typeof id !== 'string' || !/^[\w-]{20,100}$/.test(id)) return json({ code: 'tool_error' }, 400);

  const base = `https://docs.google.com/spreadsheets/d/${id}`;
  const r = await fetch(aba ? `${base}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(String(aba))}` : `${base}/export?format=csv`);
  // Planilha fechada devolve a página de login em HTML
  if (!r.ok || !(r.headers.get('content-type') ?? '').includes('text/csv')) return json({ code: 'tool_error' }, 422);
  const csv = await r.text();
  if (csv.length > 5_000_000) return json({ code: 'response_too_large' }, 413);
  return json({ csv });
});
