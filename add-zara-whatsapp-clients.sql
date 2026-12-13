-- Ajouter les clients WhatsApp (Albasse Shopping)
-- Exécuter ce script dans Supabase SQL Editor APRÈS add-zara-whatsapp.sql

-- Ajouter le client principal (numéro de test)
select public.zara_whatsapp_add_client(
  '+23599221017',  -- Numéro de téléphone
  'Albasse Shop',  -- Prénom/nom
  'loyalty'        -- Groupe: loyalty, new, flash, interested
);

-- Optionnel: Ajouter d'autres clients test
-- select public.zara_whatsapp_add_client('+235xxxxxxxxx', 'Client 2', 'new');
-- select public.zara_whatsapp_add_client('+235xxxxxxxxx', 'Client 3', 'flash');

-- Vérifier les clients ajoutés
select phone_number, first_name, client_group, subscription_status
from public.zara_whatsapp_clients
order by created_at desc;

-- Afficher le rapport (optionnel)
-- select * from public.zara_whatsapp_report();
