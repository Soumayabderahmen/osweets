import { createFileRoute } from "@tanstack/react-router";
import { EvenementPage } from "@/components/event/EvenementPage";
import { EVENEMENTS_ECRITS } from "@/lib/evenements";
import { SITE } from "@/lib/seo";

/**
 * Les événements sans page écrite (circoncision, ceux créés dans l'admin…).
 * Tout le contenu vient de l'admin : Événements > le nom de l'événement.
 */
export const Route = createFileRoute("/evenements/$slug")({
  head: ({ params }) => {
    const e = EVENEMENTS_ECRITS.find((x) => x.slug === params.slug);
    const nom = e?.name ?? "Événement";
    return {
      meta: [
        { title: `${nom} — Ö' Sweets` },
        { name: "description", content: e?.description ?? "Table sucrée et salée sur devis." },
      ],
      links: [{ rel: "canonical", href: `${SITE.url}/evenements/${params.slug}` }],
    };
  },
  component: Page,
});

function Page() {
  const { slug } = Route.useParams();
  return <EvenementPage slug={slug} />;
}
