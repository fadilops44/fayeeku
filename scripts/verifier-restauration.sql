-- Contrôles comparés entre la base d'origine et la base restaurée (scripts/verifier-restauration.sh).
-- Seulement des empreintes et des totaux : aucune donnée personnelle n'est affichée.
SELECT 'table ' || tablename || ' : '
  || (xpath('/row/c/text()', query_to_xml(format('SELECT count(*) AS c FROM %I', tablename), false, true, '')))[1]::text || ' lignes, empreinte '
  || (xpath('/row/h/text()', query_to_xml(format('SELECT coalesce(md5(string_agg(t::text, ''|'' ORDER BY t::text)), ''vide'') AS h FROM %I t', tablename), false, true, '')))[1]::text
FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;
SELECT 'échéances par statut : ' || coalesce(string_agg(status || '=' || n || ' (dû ' || total || ', versé ' || paid || ' FCFA)', ', ' ORDER BY status), 'aucune')
FROM (SELECT status::text, count(*) n, sum(amount) total, sum("amountPaid") paid FROM "Invoice" GROUP BY status) x;
SELECT 'paiements par statut : ' || coalesce(string_agg(status || '=' || n || ' (' || total || ' FCFA)', ', ' ORDER BY status), 'aucun')
FROM (SELECT status::text, count(*) n, sum(amount) total FROM "Transaction" GROUP BY status) x;
SELECT 'reçus (jetons) : ' || count("receiptToken") || ', clés Wave chiffrées : ' || (SELECT count(*) FROM "Merchant" WHERE "waveApiKeyEnc" IS NOT NULL) FROM "Transaction";
SELECT 'cohérence : échéances dont le versé diffère de la somme des paiements réussis = ' || count(*)
FROM "Invoice" i WHERE i."amountPaid" <> coalesce((SELECT sum(amount) FROM "Transaction" t WHERE t."invoiceId" = i.id AND t.status = 'SUCCESS'), 0);
SELECT 'orphelins : paiements sans échéance = ' || (SELECT count(*) FROM "Transaction" t LEFT JOIN "Invoice" i ON i.id = t."invoiceId" WHERE i.id IS NULL)
  || ', échéances sans inscription = ' || (SELECT count(*) FROM "Invoice" i LEFT JOIN "Subscription" s ON s.id = i."subscriptionId" WHERE s.id IS NULL);
SELECT 'contraintes : ' || (SELECT count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public')
  || ', index : ' || (SELECT count(*) FROM pg_indexes WHERE schemaname = 'public');
