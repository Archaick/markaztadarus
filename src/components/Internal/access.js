import { AnakIcon, BelajarIcon, CertificatesIcon, FormsIcon, GlobalIcon, PuasaIcon, RedirectsIcon, SiteIcon, SupervisiIcon } from "./portalIcons";

// The one account that can invite admins. Mirrored in firestore.rules.
export const SUPER_ADMIN_EMAIL = "saeedhareez@gmail.com";

export const ADMINS_COLLECTION = "internal_admins";

// Every internal dashboard an admin can be given. To add a new one, add it
// here, add its key to the hasOnly() list in firestore.rules, give it a
// features.<key> title/description in public/locales/*/internal/Internal.json,
// and guard its route with <RequireFeature feature="...">.
export const FEATURES = [
  {
    key: "certificates",
    href: "/cert-admin",
    icon: CertificatesIcon,
    color: "#a85a1c",
  },
  {
    key: "redirects",
    href: "/internal/redirect-manager",
    icon: RedirectsIcon,
    color: "#244f8a",
  },
  {
    key: "forms",
    href: "/internal/forms",
    icon: FormsIcon,
    color: "#1c6650",
  },
  {
    key: "supervisi",
    href: "/internal/supervisi",
    icon: SupervisiIcon,
    color: "#7a5a1e",
  },
  {
    key: "site",
    href: "/internal/website",
    icon: SiteIcon,
    color: "#3a4b69",
  },
  {
    key: "global",
    href: "/internal/global",
    icon: GlobalIcon,
    color: "#1f4a86",
  },
  {
    key: "belajar",
    href: "/belajar?program=guru",
    icon: BelajarIcon,
    color: "#14574a",
  },
  // the children's books: its own permission, apart from Belajar 5T (the teachers')
  {
    key: "anak",
    href: "/belajar?program=anak",
    icon: AnakIcon,
    color: "#1d8a6b",
  },
  // Tadarus Ayat Puasa: the Ramadan booklet, for communities and schools
  {
    key: "puasa",
    href: "/internal/puasa",
    icon: PuasaIcon,
    color: "#1d2f5c",
  },
];

// the learning platform's two permissions, given from its own Admin access page
export const LEARNING_KEYS = ["belajar", "anak"];

export const FEATURE_KEYS = FEATURES.map((f) => f.key);

export const featureByKey = (key) => FEATURES.find((f) => f.key === key);

export const normalizeEmail = (value) => (value || "").trim().toLowerCase();

export const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(value));
