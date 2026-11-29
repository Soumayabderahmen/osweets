import { createCsrfMiddleware, createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

/**
 * Protection contre les requêtes venues d'un autre site (CSRF).
 *
 * Le cookie de session de l'admin part aussi depuis un autre site
 * (`SameSite=None`, nécessaire à l'aperçu Lovable). Sans ce filtre, une page
 * piégée ouverte par l'administratrice connectée pourrait appeler les
 * fonctions serveur (changer un prix, cacher un produit…). Le navigateur dit
 * d'où vient chaque appel : seuls ceux du site lui-même passent.
 */
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware, errorMiddleware],
}));
