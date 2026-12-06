-- La partie « Coffrets & Cadeaux » passe dans la base, pour être gérée depuis l'admin.
--
-- * coffrets       : un format par ligne (6, 12, 18… pièces) : nom, phrase, photo,
--                    prix du coffret garni, en ligne, badge « Le plus offert », et
--                    les pâtisseries retirées de ce coffret. Toute autre pâtisserie
--                    en ligne de la Pâtisserie Tunisienne y est proposée d'office.
-- * coffret_config : la carte cadeau, l'emballage premium et les textes de la page
--                    /cadeaux. Le prix de l'emballage reste dans les réglages
--                    (gift_wrap_price), comme avant.
--
-- Le serveur lit le prix ici au moment de la commande ; si la table manque, il
-- garde l'ancienne formule.

CREATE TABLE IF NOT EXISTS public.coffrets (
  pieces integer PRIMARY KEY CHECK (pieces > 0),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  image_key text,
  image_url text,
  price numeric(10, 2) NOT NULL CHECK (price > 0),
  visible boolean NOT NULL DEFAULT true,
  featured boolean NOT NULL DEFAULT false,
  excluded text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.coffret_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS coffrets_touch ON public.coffrets;
CREATE TRIGGER coffrets_touch BEFORE UPDATE ON public.coffrets
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS coffret_config_touch ON public.coffret_config;
CREATE TRIGGER coffret_config_touch BEFORE UPDATE ON public.coffret_config
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Les six coffrets du site, aux prix de l'ancienne formule (3,50 € la pièce + supplément).
INSERT INTO public.coffrets (pieces, name, description, image_key, price, featured, sort_order) VALUES
  (6,  'Coffret Dégustation', 'Six pièces pour goûter, offrir ou se faire plaisir.', 'coffret-or-citron-amande-tulle.jpg', 21, false, 10),
  (12, 'Coffret Découverte',  'Douze pièces : le coffret qu''on offre le plus.',     'coffret-or-croissants-pistache.jpg', 42, true,  20),
  (18, 'Coffret Partage',     'Dix-huit pièces, à partager en famille.',              'coffret-or-mignardises-chocolat.jpg', 68, false, 30),
  (24, 'Coffret Prestige',    'Vingt-quatre pièces dans le coffret doré.',            'coffret-or-noix-chocolat-or.jpg',     92, false, 40),
  (36, 'Coffret Réception',   'Trente-six pièces pour recevoir.',                     'cat-coffrets.jpg',                   141, false, 50),
  (48, 'Coffret Royal',       'Quarante-huit pièces : le grand coffret de fête.',     'plateau-or-assortiment-signature.jpg', 183, false, 60)
ON CONFLICT (pieces) DO NOTHING;

INSERT INTO public.coffret_config (id, data) VALUES (1, '{
  "carte": { "proposee": true, "max": 150, "sansPrix": true },
  "emballage": true,
  "page": {
    "titre": "Coffrets & Cadeaux",
    "texte": "Nos pâtisseries dans leur coffret doré. Chacun s''offre, avec une carte et votre message.",
    "image_key": "cat-coffrets.jpg",
    "image_url": null,
    "note": "Chaque coffret est un cadeau. En composant votre coffret, cochez « C''est un cadeau » : nous glissons une carte avec le prénom de la personne et votre message, écrit à la main."
  },
  "pro": {
    "visible": true,
    "titre": "Cadeaux d''entreprise",
    "texte": "Coffrets à votre logo, avec votre message, pour vos clients et collaborateurs.",
    "image_key": "cat-coffrets.jpg",
    "image_url": null
  }
}'::jsonb)
ON CONFLICT (id) DO NOTHING;
