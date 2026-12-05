// Référencement de tobe.eledji.com : balises par page, données structurées, sitemap.
// Fonctions pures (sans base ni réseau) : testées dans seo.test.ts.

export const SITE = "https://tobe.eledji.com";
export const DEFAULT_IMAGE = `${SITE}/og.png`;
export const BRAND = "ToBe Lomé";

/** Le strict nécessaire d'un événement pour le référencement (sous-ensemble de TobeEvent). */
export interface SeoEvent {
  id: string;
  slug: string;
  title: string;
  category: string;
  startsAt: string;
  endsAt: string | null;
  venue: string;
  city: string;
  description: string;
  cover: string | null;
  visibility: "public" | "unlisted" | "private";
  access: "free" | "paid" | "invite" | "none";
  ticketTypes: { price: number; quota?: number | null; sold?: number }[];
  organizerName: string;
  entryInfo?: string | null;
  /** En vérification ou retiré par l'équipe : jamais montré aux moteurs. */
  moderation?: "review" | "suspended" | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
}

/** Visible dans Google et Bing : public et pas en modération. */
export const isListed = (e: SeoEvent) => e.visibility === "public" && !e.moderation;

export interface SeoContest {
  id: string;
  eventId: string;
  title: string;
  closesAt: string;
  candidates: { name: string }[];
}

export interface SeoCagnotte {
  id: string;
  eventId: string;
  title: string;
  description: string;
}

export interface PageMeta {
  status: number;
  title: string;
  description: string;
  canonical: string | null;
  image: string;
  robots: string | null;
  jsonLd: object[];
  /** HTML lisible placé dans #root : remplacé par l'application dès que React démarre. */
  body: string;
}

export const esc = (s: string) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export const clip = (s: string, n: number) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
};

const absolute = (u: string | null) => (!u ? DEFAULT_IMAGE : /^https?:\/\//.test(u) ? u : `${SITE}${u.startsWith("/") ? "" : "/"}${u}`);

export const dateFr = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lome" }).format(new Date(iso));

/** Heure de Lomé, « 20 h » ou « 20 h 30 ». */
export const heureFr = (iso: string) => {
  const [h, m] = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Africa/Lome" }).format(new Date(iso)).split(":");
  return `${Number(h)} h${m && m !== "00" ? ` ${m}` : ""}`;
};

/** Titre de 60 caractères au plus : on prend la première version qui tient, sinon on coupe la plus courte. */
export const fitTitle = (...versions: string[]) => versions.find((v) => v.length <= 60) ?? clip(versions[versions.length - 1], 60);

/** L'entreprise ELEDJI SARL U, telle que décrite sur eledji.com (même @id : Google relie les deux sites). */
export const ELEDJI_ORG = { "@type": "Organization", "@id": "https://eledji.com/#organisation", name: "ELEDJI", legalName: "ELEDJI SARL U", url: "https://eledji.com" } as const;

/** Fil d'Ariane : données structurées + liens visibles. Le dernier élément est la page elle-même. */
export function breadcrumb(items: Array<[name: string, path: string]>) {
  const all: Array<[string, string]> = [["Accueil", "/"], ...items];
  return {
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: all.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${p}` })),
    },
    html: `<nav aria-label="Fil d'Ariane">${all.map(([name, p], i) => (i === all.length - 1 ? esc(name) : `<a href="${esc(p)}">${esc(name)}</a>`)).join(" › ")}</nav>`,
  };
}

/** La page dans le site ToBe, publiée par ToBe (elle-même marque d'ELEDJI SARL U). */
const webPage = (type: string, path: string, name: string, description: string) => ({
  "@context": "https://schema.org",
  "@type": type,
  "@id": `${SITE}${path}#page`,
  url: `${SITE}${path}`,
  name,
  description,
  inLanguage: "fr",
  isPartOf: { "@type": "WebSite", "@id": `${SITE}/#site`, name: BRAND, url: `${SITE}/` },
  publisher: { "@type": "Organization", "@id": `${SITE}/#org`, name: BRAND, parentOrganization: ELEDJI_ORG },
});

const soldOut = (e: SeoEvent) => e.access === "paid" && e.ticketTypes.length > 0 && e.ticketTypes.every((t) => !!t.quota && (t.sold ?? 0) >= t.quota);

const priceFrom = (e: SeoEvent) => (e.access === "paid" && e.ticketTypes.length ? Math.min(...e.ticketTypes.map((t) => t.price)) : 0);

const CATEGORIES: Record<string, string> = {
  concert: "Concert",
  soiree: "Soirée",
  corporate: "Événement professionnel",
  culture: "Culture",
  mariage: "Mariage",
  concours: "Concours",
  sport: "Sport",
  religieux: "Événement religieux",
  funerailles: "Funérailles",
  anniversaire: "Anniversaire",
  autre: "Événement",
};

// ---------------------------------------------------------------------------
// Pages fixes
// ---------------------------------------------------------------------------

const navLinks = `<nav><a href="/">Accueil</a> · <a href="/evenements-a-lome">Événements à Lomé</a> · <a href="/explorer">Rechercher un événement</a> · <a href="/prestataires">Prestataires événementiels</a> · <a href="/organiser">Organisation d'événements</a> · <a href="/photos">Retrouver mes photos</a> · <a href="/observatoire">Observatoire des événements</a> · <a href="/securite">Payer en sécurité</a> · <a href="https://eledji.com">Un service ELEDJI</a></nav>`;

function eventList(events: SeoEvent[]) {
  if (!events.length) return "<p>Aucun événement public à venir pour le moment. Les organisateurs publient leurs événements sur ToBe en 2 minutes.</p>";
  return `<ul>${events
    .map((e) => `<li><a href="/evenement/${encodeURIComponent(e.slug)}">${esc(e.title)}</a> — ${esc(e.venue)}, ${esc(e.city)}, ${esc(dateFr(e.startsAt))}</li>`)
    .join("")}</ul>`;
}

export function explorerMeta(upcoming: SeoEvent[]): PageMeta {
  return {
    status: 200,
    title: "Rechercher un événement à Lomé par date et catégorie | ToBe",
    description:
      "Que faire à Lomé ? L'agenda des événements mis à jour chaque jour : concerts, soirées, conférences, concours et festivals. Réservez vos places sur ToBe.",
    canonical: `${SITE}/explorer`,
    image: DEFAULT_IMAGE,
    robots: null,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Événements à venir à Lomé",
        itemListElement: upcoming.slice(0, 50).map((e, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/evenement/${e.slug}`, name: e.title })),
      },
      breadcrumb([["Rechercher un événement", "/explorer"]]).jsonLd,
    ],
    body: `<main>${breadcrumb([["Rechercher un événement", "/explorer"]]).html}<h1>Rechercher un événement à Lomé</h1><p>Concerts, soirées, conférences, concours, festivals : cherchez un événement par date, catégorie ou prix. L'agenda complet est sur la page <a href="/evenements-a-lome">Événements à Lomé</a>.</p>${eventList(upcoming)}${navLinks}</main>`,
  };
}

/** Répartit les événements à venir : ce week-end, cette semaine, ce mois-ci, plus tard (heure de Lomé = UTC). */
export function periodes(events: SeoEvent[], now = new Date()) {
  const DAY = 86_400_000;
  const debut = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dow = new Date(debut).getUTCDay();
  const vendredi = dow === 6 ? debut - DAY : dow === 0 ? debut - 2 * DAY : debut + ((5 - dow + 7) % 7) * DAY;
  const finWeekend = vendredi + 3 * DAY;
  const enCours = (e: SeoEvent, from: number, to: number) => {
    const t = new Date(e.startsAt).getTime();
    const end = e.endsAt ? new Date(e.endsAt).getTime() : t + 8 * 3600_000;
    return t < to && end >= from;
  };
  const vus = new Set<string>();
  const prendre = (f: (e: SeoEvent) => boolean) => events.filter((e) => !vus.has(e.id) && f(e)).map((e) => (vus.add(e.id), e));
  const weekend = prendre((e) => enCours(e, Math.max(vendredi, debut), finWeekend));
  const semaine = prendre((e) => enCours(e, debut, debut + 7 * DAY));
  const mois = prendre((e) => enCours(e, debut, debut + 31 * DAY));
  const plusTard = prendre(() => true);
  return { weekend, semaine, mois, plusTard };
}

/** Page « Événements à Lomé » : l'agenda de la ville, rangé par période, mis à jour à chaque visite. */
export const LOME = {
  title: "Événements à Lomé : que faire cette semaine ? | ToBe",
  description: "Tous les événements à Lomé : concerts, soirées, conférences, festivals et concours, ce week-end, cette semaine et ce mois-ci. Mis à jour chaque jour.",
  h1: "Événements à Lomé",
  intro: "Concerts, soirées, conférences, festivals, concours, spectacles : voici l'agenda des événements publics à Lomé, mis à jour chaque jour par les organisateurs sur ToBe. Réservez vos places en Mobile Money, votez pour vos candidats et retrouvez vos photos après l'événement.",
} as const;

export function lomeMeta(upcoming: SeoEvent[], now = new Date()): PageMeta {
  const p = periodes(upcoming, now);
  const bloc = (titre: string, list: SeoEvent[]) => (list.length ? `<h2>${esc(titre)}</h2>${eventList(list)}` : "");
  const prochain = upcoming.slice(0, 3).map((e) => e.title).join(", ");
  const faq: Array<[string, string]> = [
    ["Que faire à Lomé ce week-end ?", p.weekend.length ? `Ce week-end à Lomé : ${p.weekend.slice(0, 5).map((e) => e.title).join(", ")}. Retrouvez tout l'agenda sur ToBe.` : `Consultez l'agenda ToBe des prochains jours${prochain ? ` : ${prochain}` : ""}.`],
    ["Où trouver les événements à Lomé ?", "Sur ToBe (tobe.eledji.com), l'agenda des événements de Lomé : concerts, soirées, conférences, concours et festivals, avec réservation en ligne."],
    ["Comment publier mon événement à Lomé ?", "Créez votre événement gratuitement sur ToBe en 2 minutes : il apparaît dans l'agenda et vous pouvez vendre vos billets en Mobile Money."],
  ];
  return {
    status: 200,
    title: LOME.title,
    description: LOME.description,
    canonical: `${SITE}/evenements-a-lome`,
    image: DEFAULT_IMAGE,
    robots: null,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: LOME.h1,
        url: `${SITE}/evenements-a-lome`,
        about: { "@type": "City", name: "Lomé" },
        mainEntity: {
          "@type": "ItemList",
          name: "Événements à venir à Lomé",
          itemListElement: upcoming.slice(0, 50).map((e, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/evenement/${e.slug}`, name: e.title })),
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })),
      },
      breadcrumb([[LOME.h1, "/evenements-a-lome"]]).jsonLd,
    ],
    body: `<main>${breadcrumb([[LOME.h1, "/evenements-a-lome"]]).html}<h1>${esc(LOME.h1)}</h1><p>${esc(LOME.intro)}</p>${
      upcoming.length
        ? bloc("Ce week-end à Lomé", p.weekend) + bloc("Cette semaine", p.semaine) + bloc("Ce mois-ci", p.mois) + bloc("Plus tard", p.plusTard)
        : eventList([])
    }${faq.map(([q, r]) => `<h2>${esc(q)}</h2><p>${esc(r)}</p>`).join("")}${navLinks}</main>`,
  };
}

const ORG_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE}/#site`,
      name: BRAND,
      alternateName: ["ToBe", "ToBe Event", "ToBe Events", "ToBe Événements", "ToBe by ELEDJI"],
      url: `${SITE}/`,
      inLanguage: "fr",
      publisher: { "@id": `${SITE}/#org` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE}/#org`,
      name: BRAND,
      alternateName: ["ToBe", "ToBe Event", "ToBe Events", "ToBe Événements", "ToBe by ELEDJI"],
      url: `${SITE}/`,
      logo: `${SITE}/icon-512.png`,
      description: "Plateforme et agence des événements de Lomé : agenda, billetterie Mobile Money, votes, cagnottes, galeries photo, et organisation complète d'événements.",
      slogan: "We bring events to life.",
      areaServed: { "@type": "Country", name: "Togo" },
      address: { "@type": "PostalAddress", addressLocality: "Lomé", addressCountry: "TG" },
      knowsAbout: ["Événements à Lomé", "Billetterie Mobile Money", "Organisation d'événements", "Concerts au Togo", "Festivals au Togo"],
      parentOrganization: ELEDJI_ORG,
    },
  ],
};

const HOME_SECTIONS = [
  ["Réserver ses places", "Choisissez votre billet et réservez votre place en quelques secondes, avec le Mobile Money (Moov Money, Mixx by Yas). Votre billet à QR code reste disponible sur votre téléphone, même sans connexion, et se scanne à l'entrée."],
  ["Voter pour ses candidats", "Miss, concours de talents, élections de quartier : votez gratuitement ou avec des packs de votes, suivez les résultats et consultez le certificat de transparence de chaque vote."],
  ["Contribuer aux cagnottes", "Mariages, anniversaires, projets d'associations : contribuez en Mobile Money depuis le Togo, ou par carte depuis l'étranger, et laissez un mot dans le livre d'or."],
  ["Retrouver ses photos grâce à son visage", "Avec le Pass ToBe, vous retrouvez les photos de l'événement où vous apparaissez. L'empreinte de votre visage est calculée sur votre téléphone et vous êtes prévenu quand une nouvelle galerie vous contient."],
  ["Publier ou confier son événement", "Les organisateurs publient leur événement gratuitement en 2 minutes, vendent leurs billets et scannent les entrées. L'agence ToBe peut aussi prendre en charge toute l'organisation."],
]
  .map(([t, p]) => `<h2>${esc(t)}</h2><p>${esc(p)}</p>`)
  .join("") + `<p>ToBe est une marque d'<a href="https://eledji.com/entreprise">ELEDJI SARL U</a>, entreprise togolaise basée à Lomé.</p>`;

/** Page d'accueil : les prochains événements en liens lisibles par Google et Bing. */
export function homeMeta(upcoming: SeoEvent[]): PageMeta {
  return {
    status: 200,
    title: "ToBe Lomé : événements à Lomé, billets et photos",
    description: "Que faire à Lomé ? Concerts, soirées, festivals : réservez en Mobile Money, votez, contribuez aux cagnottes et retrouvez vos photos par votre visage.",
    canonical: `${SITE}/`,
    image: DEFAULT_IMAGE,
    robots: null,
    jsonLd: [
      ORG_LD,
      { "@context": "https://schema.org", "@type": "ItemList", name: "Prochains événements à Lomé", itemListElement: upcoming.slice(0, 30).map((e, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/evenement/${e.slug}`, name: e.title })) },
    ],
    body: `<main><h1>ToBe Lomé — les événements de Lomé</h1><p>ToBe Lomé (aussi appelé ToBe Event ou ToBe Événements) est la plateforme et l'agence des événements de Lomé. Découvrez les concerts, soirées, conférences, concours et festivals de Lomé et du Togo. Réservez vos places en Mobile Money (Moov, Mixx), votez pour vos candidats, contribuez aux cagnottes et retrouvez vos photos d'événement grâce à votre visage.</p><h2>Prochains événements</h2>${eventList(upcoming.slice(0, 30))}<p><a href="/evenements-a-lome">Tout l'agenda des événements à Lomé</a> · <a href="/creer">Publier un événement gratuitement</a></p>${HOME_SECTIONS}${navLinks}</main>`,
  };
}

/** Pages d'information (contenu fixe). */
const INFO_SECTIONS: Record<"observatoire" | "securite" | "confidentialite", Array<[string, string]>> = {
  observatoire: [
    ["Ce que mesure l'observatoire", "Le nombre d'événements publiés chaque mois, leur répartition par type (concerts, soirées, conférences, concours, festivals, cultes, sport), par ville et par jour de la semaine, le nombre de billets émis et le prix moyen d'entrée."],
    ["D'où viennent les chiffres", "Des événements publics publiés sur ToBe par les organisateurs de Lomé et du Togo. Les chiffres sont agrégés : aucun nom, aucun numéro, aucune donnée personnelle n'est publiée."],
    ["Réutiliser les données", "Journalistes, étudiants, institutions, organisateurs : les chiffres sont libres de réutilisation."],
  ],
  securite: [
    ["Des organisateurs vérifiés", "Avant de vendre des billets, l'organisateur fait vérifier son identité par l'équipe ToBe. Les événements signalés sont contrôlés, avec preuves à l'appui, et retirés si besoin."],
    ["Votre argent est protégé", "L'argent des billets est gardé jusqu'à 24 heures après l'événement. Si l'événement est annulé, les billets achetés en ligne sont remboursés automatiquement."],
    ["Un billet impossible à copier", "Le QR code de votre billet change toutes les 30 secondes : une capture d'écran ne permet pas d'entrer à votre place. Le billet reste lisible même sans connexion internet."],
  ],
  confidentialite: [
    ["Votre visage reste sur votre téléphone", "Pour le Pass ToBe, l'empreinte de votre visage est calculée dans votre navigateur. Le selfie ne quitte pas votre téléphone : seule une suite de 128 nombres est envoyée, avec votre accord."],
    ["Vous gardez la main", "Vous pouvez choisir de ne jamais apparaître dans les résultats, demander le retrait d'une photo et effacer vos données à tout moment. Sans usage pendant 12 mois, l'empreinte est effacée automatiquement."],
    ["Le cadre légal", "ToBe applique la loi togolaise n° 2019-014 relative à la protection des données à caractère personnel. ToBe est une marque d'ELEDJI SARL U, à Lomé."],
  ],
};

export function infoMeta(page: "observatoire" | "securite" | "confidentialite"): PageMeta {
  const pages = {
    observatoire: ["Observatoire des événements au Togo | ToBe Lomé", "Combien d'événements à Lomé, quels jours, quels types, combien de billets ? Les chiffres ouverts de la vie culturelle au Togo, mis à jour en continu.", "Observatoire des événements au Togo", "Les chiffres de la vie culturelle de Lomé et du Togo : événements par mois, par type, par ville et par jour, billets émis, prix moyen. Données agrégées, sans aucune donnée personnelle, libres de réutilisation."],
    securite: ["Acheter ses billets en toute sécurité à Lomé | ToBe Lomé", "Organisateurs vérifiés, argent gardé jusqu'après l'événement, remboursement si annulation, QR anti-capture : comment ToBe protège vos achats.", "Payer en toute sécurité sur ToBe", "Organisateurs vérifiés par l'équipe, événements contrôlés avec preuves, argent des billets gardé jusqu'à 24 h après l'événement, remboursement automatique en cas d'annulation, QR code qui change toutes les 30 secondes."],
    confidentialite: ["Vos données et votre visage : ce que fait ToBe | ToBe Lomé", "Empreinte du visage calculée sur votre téléphone, accord obligatoire, effacement automatique, retrait des photos : vos données sur ToBe (loi 2019-014).", "Vos photos, votre visage, vos règles", "ToBe applique la loi togolaise n° 2019-014 sur les données personnelles : empreinte du visage avec accord, effacée après 12 mois sans usage, retrait des photos, visages des proches avec leur accord."],
  } as const;
  const [title, description, h1, text] = pages[page];
  const fil = breadcrumb([[h1, `/${page}`]]);
  const sections = INFO_SECTIONS[page].map(([t, p]) => `<h2>${esc(t)}</h2><p>${esc(p)}</p>`).join("");
  return {
    status: 200,
    title,
    description,
    canonical: `${SITE}/${page}`,
    image: DEFAULT_IMAGE,
    robots: null,
    jsonLd: [webPage(page === "observatoire" ? "CollectionPage" : "WebPage", `/${page}`, h1, description), fil.jsonLd],
    body: `<main>${fil.html}<h1>${esc(h1)}</h1><p>${esc(text)}</p>${sections}${navLinks}</main>`,
  };
}

/** Agence : ToBe organise l'événement du client (page /organiser). */
export const AGENCY = {
  title: "Organisation d'événements à Lomé | ToBe",
  description: "ToBe organise votre événement à Lomé : mariage, anniversaire, lancement, séminaire, concert. Concept, prestataires, décoration, communication et jour J.",
  h1: "Organisation d'événements à Lomé",
  text: "L'agence ToBe conçoit, organise et fait connaître votre événement : mariages et fêtes de famille, lancements, séminaires, conférences, galas, concerts et festivals. Un seul interlocuteur, une équipe de maîtres de cérémonie, décorateurs, techniciens, photographes et communicants, un devis écrit, une coordination complète le jour J et un bilan après l'événement.",
  services: ["Conception du concept, du programme et du budget", "Choix du lieu et coordination des prestataires", "Décoration et mise en scène", "Son, lumière et animation", "Communication, invitations et billetterie", "Photo et vidéo, avec galerie et Pass ToBe", "Coordination complète le jour J"],
} as const;

export function agencyMeta(): PageMeta {
  const url = `${SITE}/organiser`;
  const fil = breadcrumb([[AGENCY.h1, "/organiser"]]);
  return {
    status: 200,
    title: AGENCY.title,
    description: AGENCY.description,
    canonical: url,
    image: DEFAULT_IMAGE,
    robots: null,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Service",
        "@id": `${url}#service`,
        name: "Organisation d'événements à Lomé",
        serviceType: "Organisation d'événements",
        url,
        description: AGENCY.description,
        provider: { "@type": "Organization", "@id": `${SITE}/#org`, name: BRAND, url: `${SITE}/`, parentOrganization: ELEDJI_ORG },
        areaServed: { "@type": "City", name: "Lomé" },
        hasOfferCatalog: { "@type": "OfferCatalog", name: "Services de l'agence ToBe", itemListElement: AGENCY.services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s } })) },
      },
      fil.jsonLd,
    ],
    body: `<main>${fil.html}<h1>${esc(AGENCY.h1)}</h1><p>${esc(AGENCY.text)}</p><ul>${AGENCY.services.map((s) => `<li>${esc(s)}</li>`).join("")}</ul><p><a href="/organiser">Demander un devis</a></p>${navLinks}</main>`,
  };
}

/** Le strict nécessaire d'un prestataire validé (jamais son téléphone ni son e-mail). */
export interface SeoProvider {
  id: string;
  status: "pending" | "approved" | "rejected";
  name: string;
  category: string;
  city: string;
  certified: boolean;
  bio: string;
}

export const PROVIDER_CATEGORIES: Record<string, string> = {
  mc: "Maîtres de cérémonie",
  son: "Sonorisation, DJ et lumière",
  photo: "Photographes et vidéastes",
  deco: "Décoration",
  traiteur: "Traiteurs",
  securite: "Sécurité",
  costume: "Costumes et tenues",
  logistique: "Logistique",
};

export function providersMeta(providers: SeoProvider[] = []): PageMeta {
  const title = "Prestataires événementiels à Lomé : DJ, déco, photo | ToBe";
  const description = "Trouvez les prestataires de votre événement à Lomé : maîtres de cérémonie, sono, photographes, décorateurs, traiteurs, sécurité. Demandez un devis sur ToBe.";
  const fil = breadcrumb([["Prestataires événementiels", "/prestataires"]]);
  const valides = providers.filter((p) => p.status === "approved");
  const sections = Object.entries(PROVIDER_CATEGORIES)
    .map(([k, label]) => {
      const list = valides.filter((p) => p.category === k);
      return `<h2>${esc(label)} à Lomé</h2>${
        list.length
          ? `<ul>${list.map((p) => `<li><strong>${esc(p.name)}</strong>${p.certified ? " (Certifié ToBe)" : ""} — ${esc(p.city || "Lomé")}${p.bio ? `. ${esc(clip(p.bio, 160))}` : ""}</li>`).join("")}</ul>`
          : "<p>Aucun prestataire validé dans cette catégorie pour le moment.</p>"
      }`;
    })
    .join("");
  return {
    status: 200,
    title,
    description,
    canonical: `${SITE}/prestataires`,
    image: DEFAULT_IMAGE,
    robots: null,
    jsonLd: [webPage("CollectionPage", "/prestataires", "Prestataires événementiels à Lomé", description), fil.jsonLd],
    body: `<main>${fil.html}<h1>Prestataires événementiels à Lomé</h1><p>Maîtres de cérémonie, sonorisation, photographes, décoration, traiteurs, sécurité, costumes et logistique : comparez les prestataires de Lomé, repérez le badge « Certifié ToBe » et demandez un devis directement sur ToBe. Vous êtes prestataire ? Inscrivez-vous pour recevoir des demandes d'organisateurs.</p>${sections}<p>Vous préférez déléguer ? <a href="/organiser">L'agence ToBe organise votre événement</a> avec ses prestataires.</p>${navLinks}</main>`,
  };
}

// ---------------------------------------------------------------------------
// Événement, vote, cagnotte
// ---------------------------------------------------------------------------

export function eventJsonLd(e: SeoEvent) {
  const url = `${SITE}/evenement/${e.slug}`;
  const price = priceFrom(e);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    description: clip(e.description, 500),
    startDate: e.startsAt,
    ...(e.endsAt ? { endDate: e.endsAt } : {}),
    eventStatus: e.cancelledAt ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: e.venue,
      address: { "@type": "PostalAddress", streetAddress: e.venue, addressLocality: e.city || "Lomé", addressCountry: "TG" },
    },
    image: [absolute(e.cover)],
    url,
    ...(e.access === "free" || e.access === "paid"
      ? {
          offers: {
            "@type": "Offer",
            url: `${url}/billets`,
            price,
            priceCurrency: "XOF",
            availability: e.cancelledAt || soldOut(e) ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
          },
        }
      : {}),
    organizer: { "@type": "Organization", name: e.organizerName },
    inLanguage: "fr",
  };
}

/** Page d'un événement. `others` : les prochains événements publics, pour proposer d'autres sorties (liens internes). */
export function eventMeta(e: SeoEvent, others: SeoEvent[] = [], now = new Date()): PageMeta {
  const url = `${SITE}/evenement/${e.slug}`;
  // Un événement privé ne révèle ni son titre ni son contenu.
  if (e.visibility === "private") {
    return {
      status: 200,
      title: `Événement privé | ${BRAND}`,
      description: "Cet événement est réservé aux invités. Entrez le code d'accès reçu avec votre invitation.",
      canonical: null,
      image: DEFAULT_IMAGE,
      robots: "noindex, nofollow",
      jsonLd: [],
      body: "",
    };
  }
  const price = priceFrom(e);
  const when = dateFr(e.startsAt);
  const ville = e.city || "Lomé";
  const annule = e.cancelledAt ? "Annulé · " : "";
  const passe = !isUpcoming(e, now);
  const fil = breadcrumb([["Événements à Lomé", "/evenements-a-lome"], [e.title, `/evenement/${e.slug}`]]);
  // Même ville d'abord, puis les autres ; jamais l'événement lui-même.
  const autres = others
    .filter((o) => o.id !== e.id && isListed(o) && !o.cancelledAt)
    .sort((a, b) => Number((b.city || "Lomé") === ville) - Number((a.city || "Lomé") === ville))
    .slice(0, 6);
  const priceText = e.cancelledAt
    ? `Événement annulé${e.cancelReason ? ` : ${e.cancelReason}` : ""}. Les billets achetés en ligne sont remboursés.`
    : e.access === "invite"
      ? "Sur invitation."
      : e.access === "none"
        ? clip(e.entryInfo || "Infos d'entrée auprès de l'organisateur.", 120)
        : price === 0
          ? "Entrée gratuite."
          : `Places dès ${price.toLocaleString("fr-FR")} FCFA.`;
  return {
    status: 200,
    title: fitTitle(
      `${annule}${e.title} · ${e.venue}, ${ville} | ToBe`,
      `${annule}${e.title} à ${ville} | ${BRAND}`,
      `${annule}${e.title} à ${ville} | ToBe`,
      `${annule}${e.title} | ToBe`,
    ),
    description: clip(`${e.title} — ${when} à ${e.venue}, ${e.city || "Lomé"}. ${priceText} ${e.description}`, 158),
    canonical: url,
    image: absolute(e.cover),
    // Non listé : accessible par lien, mais jamais dans Google.
    robots: e.visibility === "unlisted" || e.moderation ? "noindex" : null,
    jsonLd: isListed(e) ? [eventJsonLd(e), fil.jsonLd] : [],
    body: `<main>${fil.html}<article><h1>${esc(e.title)}</h1><p>${esc(CATEGORIES[e.category] ?? "Événement")} · ${esc(when)} · ${esc(e.venue)}, ${esc(ville)}</p>${
      passe && !e.cancelledAt ? `<p>Cet événement a eu lieu le ${esc(when)}.</p>` : ""
    }<h2>Infos pratiques</h2><ul><li>Date : ${esc(when)}, à ${esc(heureFr(e.startsAt))}${e.endsAt ? ` (fin : ${esc(dateFr(e.endsAt) === when ? heureFr(e.endsAt) : `${dateFr(e.endsAt)}, ${heureFr(e.endsAt)}`)})` : ""}</li><li>Lieu : ${esc(e.venue)}, ${esc(ville)}</li><li>Entrée : ${esc(priceText)}</li><li>Organisateur : ${esc(e.organizerName)}</li><li>Catégorie : ${esc(CATEGORIES[e.category] ?? "Événement")}</li></ul><h2>À propos de ${esc(e.title)}</h2><p>${esc(clip(e.description, 2000))}</p>${
      (e.access === "free" || e.access === "paid") && !e.cancelledAt && !passe
        ? `<h2>Réserver sa place</h2><p>Réservez sur ToBe en quelques secondes : votre billet à QR code arrive sur votre téléphone et se présente à l'entrée. <a href="/evenement/${encodeURIComponent(e.slug)}/billets">Réserver ma place</a></p>`
        : ""
    }</article>${
      autres.length ? `<section><h2>Autres événements à venir</h2>${eventList(autres)}<p><a href="/evenements-a-lome">Tout l'agenda des événements à Lomé</a></p></section>` : ""
    }${navLinks}</main>`,
  };
}

export function contestMeta(c: SeoContest, e: SeoEvent | null): PageMeta {
  const hidden = !e || e.visibility !== "public";
  return {
    status: 200,
    title: clip(`Vote : ${c.title}${e ? ` · ${e.title}` : ""} | ${BRAND}`, 70),
    description: clip(`Votez pour votre candidat : ${c.title}${e ? `, ${e.title}` : ""}. ${c.candidates.length} candidats. Résultats et certificat de transparence sur ToBe.`, 158),
    canonical: `${SITE}/vote/${c.id}`,
    image: absolute(e?.cover ?? null),
    robots: hidden ? "noindex, nofollow" : null,
    jsonLd: [],
    body: hidden
      ? ""
      : `<main><h1>Vote : ${esc(c.title)}</h1><p>${esc(e!.title)} — ${c.candidates.length} candidats.</p><ul>${c.candidates.map((x) => `<li>${esc(x.name)}</li>`).join("")}</ul><p><a href="/evenement/${encodeURIComponent(e!.slug)}">Voir l'événement</a></p>${navLinks}</main>`,
  };
}

export function cagnotteMeta(g: SeoCagnotte, e: SeoEvent | null): PageMeta {
  const hidden = !e || e.visibility !== "public";
  return {
    status: 200,
    title: clip(`Cagnotte : ${g.title} | ${BRAND}`, 70),
    description: clip(`${g.title}${e ? ` — ${e.title}` : ""}. ${g.description} Contribuez en Mobile Money ou par carte depuis l'étranger.`, 158),
    canonical: `${SITE}/cagnotte/${g.id}`,
    image: absolute(e?.cover ?? null),
    robots: hidden ? "noindex, nofollow" : null,
    jsonLd: [],
    body: hidden ? "" : `<main><h1>${esc(g.title)}</h1><p>${esc(clip(g.description, 600))}</p>${e ? `<p><a href="/evenement/${encodeURIComponent(e.slug)}">${esc(e.title)}</a></p>` : ""}${navLinks}</main>`,
  };
}

export function notFoundMeta(): PageMeta {
  return {
    status: 404,
    title: `Page introuvable | ${BRAND}`,
    description: "Ce lien ne mène nulle part. L'événement a peut-être été retiré.",
    canonical: null,
    image: DEFAULT_IMAGE,
    robots: "noindex",
    jsonLd: [],
    body: "",
  };
}

// ---------------------------------------------------------------------------
// Injection dans le gabarit de l'application
// ---------------------------------------------------------------------------

/** Remplace les balises génériques du gabarit (index.html) par celles de la page. */
export function render(template: string, m: PageMeta): string {
  const head = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    m.canonical ? `<link rel="canonical" href="${esc(m.canonical)}" />` : "",
    m.robots ? `<meta name="robots" content="${esc(m.robots)}" />` : "",
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${BRAND}" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:image" content="${esc(m.image)}" />`,
    m.canonical ? `<meta property="og:url" content="${esc(m.canonical)}" />` : "",
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...m.jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`),
  ]
    .filter(Boolean)
    .join("\n    ");

  return template
    .replace(/<title>[\s\S]*?<\/title>\s*/i, "")
    .replace(/<meta\s+name="description"[^>]*>\s*/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, "")
    .replace(/<meta\s+name="robots"[^>]*>\s*/gi, "")
    .replace(/<meta\s+property="og:[^"]*"[^>]*>\s*/gi, "")
    .replace(/<meta\s+name="twitter:[^"]*"[^>]*>\s*/gi, "")
    .replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, "")
    .replace(/<\/head>/i, `  ${head}\n  </head>`)
    .replace(/<div id="root">[\s\S]*?<\/div>\s*<!--\/root-->/i, `<div id="root">${m.body}</div><!--/root-->`);
}

// ---------------------------------------------------------------------------
// Sitemap
// ---------------------------------------------------------------------------

export function sitemap(entries: { loc: string; lastmod?: string | Date | null }[]): string {
  const seen = new Set<string>();
  const rows = entries
    .filter((e) => (seen.has(e.loc) ? false : (seen.add(e.loc), true)))
    .map((e) => `  <url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${new Date(e.lastmod).toISOString()}</lastmod>` : ""}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`;
}

export function isUpcoming(e: SeoEvent, now = new Date()) {
  const end = e.endsAt ? new Date(e.endsAt) : new Date(new Date(e.startsAt).getTime() + 8 * 3600_000);
  return end >= now;
}
