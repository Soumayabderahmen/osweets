-- Les packs d'un événement (Mariage : Intime, Classique, Royal), réglés dans
-- l'admin, et le pack choisi dans une demande de devis.
--
-- Un pack : { id, nom, invites, prix, image_key, image_url, contenu[], vedette }.
-- Le prix est un « à partir de » : le devis final vient de l'atelier.

ALTER TABLE public.evenements
  ADD COLUMN IF NOT EXISTS packs jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.devis_demandes
  ADD COLUMN IF NOT EXISTS pack text NOT NULL DEFAULT '';

-- Les packs de l'ancienne page « Pack Mariage ».
UPDATE public.evenements SET packs = '[
  {"id": "intime", "nom": "Pack Intime", "invites": 50, "prix": 850,
   "image_key": "p-kaak-warka.jpg", "image_url": null, "vedette": false,
   "contenu": ["200 baklawas pistache", "100 kaak warka signature", "100 makrouds aux dattes",
               "Présentation buffet doré", "Livraison Île-de-France"]},
  {"id": "classique", "nom": "Pack Classique", "invites": 100, "prix": 1650,
   "image_key": "wedding-buffet.jpg", "image_url": null, "vedette": true,
   "contenu": ["Pièce montée 3 étages (parfum au choix)", "400 baklawas pistache", "200 kaak warka",
               "200 mignardises assorties", "200 makrouds", "Buffet mise en scène + arche dorée",
               "Service & livraison inclus"]},
  {"id": "royal", "nom": "Pack Royal", "invites": 200, "prix": 3200,
   "image_key": "plateau-or-assortiment-signature.jpg", "image_url": null, "vedette": false,
   "contenu": ["Pièce montée 5 étages personnalisée", "Buffet oriental complet (8 variétés, 1 500 pièces)",
               "Bar à dattes & fruits secs", "Mise en scène complète (présentoirs dorés, fleurs)",
               "Service & livraison", "Dégustation préalable offerte"]}
]'::jsonb
WHERE slug = 'mariage' AND packs = '[]'::jsonb;
