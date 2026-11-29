/* ══════════════════════════════════════════════════════════
   GRUPO CC — configuração pública do Supabase
   ══════════════════════════════════════════════════════════

   Estes dois valores são públicos por design (a publishable
   key é usada pelo browser). A segurança vem das policies RLS.

   NUNCA colocar aqui a service_role key nem a palavra-passe
   da base de dados.
   ══════════════════════════════════════════════════════════ */

'use strict';

window.GC_CONFIG = {
  SUPABASE_URL: 'https://ezhuitlpjszehvrdjpcw.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_P5Q2no4GlkfhyR0eyxx4TQ_P2GAAyXF'
};
