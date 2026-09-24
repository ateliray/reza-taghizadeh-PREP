import { createHandler } from '../_shared/server.js';
Deno.serve(createHandler({
  url: Deno.env.get('SUPABASE_URL')!,
  key: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  origins: (Deno.env.get('RT_ALLOWED_ORIGINS') || 'https://ateliray.github.io').split(',').map(x=>x.trim())
}));
