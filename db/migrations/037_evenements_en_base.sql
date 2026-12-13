-- La partie « Événements » passe dans la base, pour être gérée depuis l'admin.
--
-- * evenements       : une page par événement (/evenements/<slug>) : nom, colonne
--                      du menu, phrases, photo, ce que l'on prépare (pâtisseries,
--                      salé, gâteau, présentation, coffrets) et le calcul
--                      « Combien prévoir ? ». Les anciens « packs » en font partie.
-- * evenement_config : le bandeau, les 4 étapes et le bloc « autre événement » de
--                      la page /evenements, et l'envoi WhatsApp des demandes.
-- * devis_demandes   : chaque demande de devis envoyée depuis une page
--                      d'événement, et où l'atelier en est.

CREATE TABLE IF NOT EXISTS public.evenements (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL,
  groupe text NOT NULL DEFAULT 'Célébrations'
    CHECK (groupe IN ('Cérémonies', 'Célébrations', 'Professionnels')),
  description text NOT NULL DEFAULT '',
  card_text text NOT NULL DEFAULT '',
  image_key text,
  image_url text,
  visible boolean NOT NULL DEFAULT true,
  -- Les pâtisseries montrées (slugs de produits), 6 au plus.
  sweets text[] NOT NULL DEFAULT '{}',
  savory boolean NOT NULL DEFAULT true,
  -- La page Gâteaux montrée (gateau_pages.key), ou NULL.
  cake_page text,
  presentation boolean NOT NULL DEFAULT true,
  gift_boxes boolean NOT NULL DEFAULT false,
  sweets_per_guest integer NOT NULL DEFAULT 4 CHECK (sweets_per_guest BETWEEN 1 AND 15),
  savory_per_guest integer NOT NULL DEFAULT 3 CHECK (savory_per_guest BETWEEN 0 AND 15),
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.evenement_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.devis_demandes (
  id serial PRIMARY KEY,
  number text NOT NULL UNIQUE,
  event_slug text,
  event_name text NOT NULL,
  client_name text NOT NULL,
  contact text NOT NULL,
  event_date date,
  guests integer CHECK (guests IS NULL OR guests BETWEEN 1 AND 5000),
  budget text NOT NULL DEFAULT '',
  reception text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  interests text[] NOT NULL DEFAULT '{}',
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'nouvelle'
    CHECK (status IN ('nouvelle', 'envoye', 'accepte', 'refuse')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS devis_demandes_created ON public.devis_demandes (created_at DESC);

DROP TRIGGER IF EXISTS evenements_touch ON public.evenements;
CREATE TRIGGER evenements_touch BEFORE UPDATE ON public.evenements
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS evenement_config_touch ON public.evenement_config;
CREATE TRIGGER evenement_config_touch BEFORE UPDATE ON public.evenement_config
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS devis_demandes_touch ON public.devis_demandes;
CREATE TRIGGER devis_demandes_touch BEFORE UPDATE ON public.devis_demandes
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Les événements du site. Gender Reveal reste caché, comme aujourd'hui.
INSERT INTO public.evenements
  (slug, name, groupe, description, card_text, image_key, visible, sweets, savory, cake_page, presentation, gift_boxes, sweets_per_guest, savory_per_guest, sort_order) VALUES
  ('mariage', 'Mariage', 'Cérémonies',
   'La table sucrée et salée de votre mariage, de la pièce montée aux mignardises.',
   'Pièce montée, gâteaux d''occasion, plateaux salés et mise en place.',
   'wedding-buffet.jpg', true,
   '{kaak-warka,samsa-moelleuse,mignardises-pistache-noisette,assortiment-special}', true, 'wedding-cakes', true, false, 5, 3, 10),
  ('fiancailles', 'Fiançailles', 'Cérémonies',
   'Un plateau somptueux pour la khotba et les fiançailles.',
   'Plateaux dorés de gâteaux d''occasion, mignardises et salé.',
   'p-kaak-warka.jpg', true,
   '{kaak-warka,mignardises-pistache-noisette,kaak-louz,assortiment-special}', true, 'wedding-cakes', true, false, 5, 3, 20),
  ('circoncision', 'Circoncision / Thour', 'Cérémonies',
   'Les douceurs de la fête du thour, pour toute la famille.',
   'Gâteaux d''occasion, plateaux salés et gâteau de fête.',
   'plateau-or-assortiment-signature.jpg', true,
   '{kaak-warka,samsa-moelleuse,assortiment-special,bechkoutou}', true, 'anniversaire', true, false, 4, 3, 30),
  ('anniversaire', 'Anniversaire', 'Célébrations',
   'Le gâteau, les douceurs et le salé pour souffler les bougies.',
   'Gâteau à thème, cupcakes, mignardises et salé.',
   'cake-vanille.jpg', true,
   '{mignardises-pistache-noisette,sable,libanais}', true, 'anniversaire', false, false, 3, 3, 40),
  ('baby-shower', 'Baby Shower', 'Célébrations',
   'Des douceurs tendres pour accueillir bébé.',
   'Mignardises, cupcakes, gâteau et petites bouchées salées.',
   'p-mignardises.jpg', true,
   '{mignardises-pistache-noisette,sable,libanais}', true, 'cupcakes', true, false, 3, 3, 50),
  ('gender-reveal', 'Gender Reveal', 'Célébrations',
   'Le gâteau surprise qui révèle la couleur, et la table autour.',
   'Gâteau surprise rose ou bleu, mignardises et salé.',
   'cake-pistache.jpg', false,
   '{mignardises-pistache-noisette,sable}', true, 'anniversaire', false, false, 3, 3, 60),
  ('entreprise', 'Événement d''entreprise', 'Professionnels',
   'Séminaires, inaugurations, fêtes de fin d''année : buffet et coffrets à votre image.',
   'Buffet sucré et salé, coffrets cadeaux pour vos équipes et clients.',
   'coffret-or-noix-chocolat-or.jpg', true,
   '{mignardises-pistache-noisette,kaak-warka,bechkoutou}', true, NULL, true, true, 3, 3, 70)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.evenement_config (id, data) VALUES (1, '{
  "page": {
    "titre": "Événements",
    "texte": "Mariages, fiançailles, anniversaires, entreprises : nous préparons votre table sucrée et salée.",
    "image_key": "wedding-buffet.jpg",
    "image_url": null
  },
  "etapes": [
    ["Votre événement", "La date, le lieu et le nombre d''invités."],
    ["Votre table", "Sucré, salé, gâteau, présentation : cochez ce qui vous intéresse."],
    ["Notre proposition", "L''atelier vous répond sous 48 h avec un devis détaillé."],
    ["C''est réservé", "Un acompte de 30 % confirme la date."]
  ],
  "autre": {
    "visible": true,
    "titre": "Un événement qui n''est pas dans la liste",
    "texte": "Décrivez-le : l''atelier vous propose une table à votre image."
  },
  "whatsapp": true
}'::jsonb)
ON CONFLICT (id) DO NOTHING;
