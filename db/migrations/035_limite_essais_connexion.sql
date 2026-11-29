-- Limite des essais de mot de passe à l'admin.
--
-- Chaque échec de connexion est noté (adresse saisie, adresse IP, heure).
-- Au-delà de 5 échecs en 15 minutes pour une même adresse e-mail, ou de 20
-- pour une même adresse IP, la connexion est refusée un moment : deviner un
-- mot de passe à la chaîne devient impossible. Une connexion réussie efface
-- les échecs de l'adresse.

CREATE TABLE IF NOT EXISTS public.admin_login_failures (
  id bigserial PRIMARY KEY,
  email text NOT NULL,
  ip text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_login_failures_email_idx
  ON public.admin_login_failures (email, created_at);
CREATE INDEX IF NOT EXISTS admin_login_failures_ip_idx
  ON public.admin_login_failures (ip, created_at);
