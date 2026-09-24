import {copyFileSync} from 'node:fs';
copyFileSync(new URL('../rt-studio/domain.js',import.meta.url),new URL('../supabase/functions/_shared/domain.js',import.meta.url));
console.log('Shared business rules synchronized.');
