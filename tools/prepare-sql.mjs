import {initialState} from '../rt-studio/domain.js';import fs from 'node:fs';
const header=fs.readFileSync(new URL('../supabase/schema.sql',import.meta.url),'utf8');
const seed=initialState(false);
fs.writeFileSync(new URL('../supabase/install.sql',import.meta.url),header+'\n\n-- Empty production workspace: no sample projects or financial data.\ninsert into public.rt_state(id,data) values (1,\n$workspace$'+JSON.stringify(seed)+'$workspace$::jsonb) on conflict (id) do nothing;\n');
console.log('Production install SQL ready.');
