// Every claim on the page points at a source key below. Tier: 1 = primary (Microsoft docs),
// 2 = secondary (Message Center mirror, practitioner blog, hands-on testing), 3 = single third-party report.

export type Zone = "bc" | "both" | "bk";
export type Support = "strong" | "partial" | "weak";
export type Persona = "admin" | "intranet" | "brand" | "creator";

export interface Source {
  label: string;
  url: string;
  tier: 1 | 2 | 3;
}

export const SOURCES = {
  bcOverview: {
    label: "SharePoint Brand Center overview (Microsoft Learn)",
    url: "https://learn.microsoft.com/en-us/sharepoint/brand-center-overview",
    tier: 1,
  },
  bcFonts: {
    label: "Brand fonts (Microsoft Learn)",
    url: "https://learn.microsoft.com/en-us/sharepoint/brand-fonts",
    tier: 1,
  },
  oal: {
    label: "Organization assets library (Microsoft Learn)",
    url: "https://learn.microsoft.com/en-us/sharepoint/organization-assets-library",
    tier: 1,
  },
  pptWebFonts: {
    label: "Organization fonts in PowerPoint for the web (Microsoft Learn)",
    url: "https://learn.microsoft.com/en-us/sharepoint/support-for-organization-fonts-in-powerpoint-for-the-web",
    tier: 1,
  },
  bkOfficial: {
    label: "Create and manage official Brand kits (Microsoft Support)",
    url: "https://support.microsoft.com/en-us/topic/create-and-manage-official-brand-kits-in-the-microsoft-365-copilot-app-6bc8a5a7-5697-466b-9e1f-302a38d44afc",
    tier: 1,
  },
  bkGuidelines: {
    label: "Use guidelines to manage brand kits (Microsoft Support)",
    url: "https://support.microsoft.com/en-us/microsoft-365-copilot/use-guidelines-to-manage-brand-kits-in-the-microsoft-365-copilot-app",
    tier: 1,
  },
  pptOnBrand: {
    label: "Keep your presentation on-brand with Copilot (Microsoft Support)",
    url: "https://support.microsoft.com/en-us/powerpoint/copilot/keep-your-presentation-on-brand-with-copilot",
    tier: 1,
  },
  pptImages: {
    label: "Enable enterprise brand images with PowerPoint Copilot (Microsoft Learn)",
    url: "https://learn.microsoft.com/en-us/sharepoint/enable-enterprise-brand-images-powerpoint-copilot",
    tier: 1,
  },
  ebm: {
    label: "Enterprise brand manager policy (Microsoft Learn)",
    url: "https://learn.microsoft.com/en-us/microsoft-365/copilot/enterprise-brand-manager",
    tier: 1,
  },
  restrict: {
    label: "Restrict brand kit creation policy (Microsoft Learn)",
    url: "https://learn.microsoft.com/en-us/microsoft-365/copilot/copilot-restrict-brand-kit-creation",
    tier: 1,
  },
  mcExcel: {
    label: "MC1430537 — Copilot in Excel: Brand Kit skill (Message Center mirror)",
    url: "https://mc.merill.net/message/MC1430537",
    tier: 2,
  },
  sympmarc: {
    label: "Brand Kits in Microsoft 365: Two Features, One Goal (sympmarc.com)",
    url: "https://sympmarc.com/2026/08/04/brand-kits-in-microsoft-365-two-features-one-goal-and-why-you-should-care-about-both/",
    tier: 2,
  },
  field: {
    label: "Hands-on testing in a Copilot Premium test tenant, Sep 2026",
    url: "",
    tier: 2,
  },
  aguide: {
    label: "M365 Copilot Brand Kit — complete guide (aguidetocloud.com)",
    url: "https://www.aguidetocloud.com/blog/microsoft-365-copilot-brand-kit-complete-guide/",
    tier: 3,
  },
} satisfies Record<string, Source>;

export type SourceKey = keyof typeof SOURCES;

export const ZONES: { id: Zone; label: string; sub: string }[] = [
  { id: "bc", label: "SharePoint Brand Center", sub: "how the intranet looks" },
  { id: "both", label: "Both / shared plumbing", sub: "Org Asset Library and crossovers" },
  { id: "bk", label: "Copilot Brand Kit", sub: "what Copilot generates" },
];

export const ROWS = [
  { id: "sites", label: "SharePoint sites" },
  { id: "teams", label: "Teams & Viva" },
  { id: "files", label: "Office files, made by hand" },
  { id: "slides", label: "Copilot: slides" },
  { id: "docs", label: "Copilot: docs & sheets" },
  { id: "images", label: "Copilot: images" },
  { id: "gov", label: "Setup & governance" },
] as const;

export type RowId = (typeof ROWS)[number]["id"];

export const PERSONAS: { id: Persona; label: string }[] = [
  { id: "admin", label: "IT admin" },
  { id: "intranet", label: "Intranet / site owner" },
  { id: "brand", label: "Brand manager" },
  { id: "creator", label: "Anyone making content" },
];

export interface UseCase {
  id: string;
  short: string;
  title: string;
  zone: Zone;
  row: RowId;
  support: Support;
  personas: Persona[];
  what: string;
  gotcha?: string;
  src: SourceKey[];
}

export const USE_CASES: UseCase[] = [
  // ── Brand Center only ──
  {
    id: "bc-fonts",
    short: "Custom brand fonts on sites",
    title: "Your own fonts across SharePoint and Viva Connections",
    zone: "bc",
    row: "sites",
    support: "strong",
    personas: ["brand", "intranet"],
    what: "Upload .ttf / .otf / .woff / .woff2 (10 MB max each) to the Brand Fonts library; they become font packages site owners can pick.",
    gotcha:
      "Fonts are web-only here. In multi-geo tenants each extra geo needs its own org asset library on a Public CDN site before fonts work there.",
    src: ["bcFonts", "bcOverview"],
  },
  {
    id: "bc-themes",
    short: "Approved colour themes in “Change the look”",
    title: "Site owners pick from approved colour themes",
    zone: "bc",
    row: "sites",
    support: "strong",
    personas: ["intranet", "brand"],
    what: "Brand colours and themes defined once in the Brand Center show up in every site's Change the look panel, so site owners theme from the approved set.",
    gotcha:
      "It's opt-in per site. Brand Center offers the look; it does not force existing sites to adopt it.",
    src: ["sympmarc", "bcOverview"],
  },
  {
    id: "bc-multi",
    short: "Several brands, one Brand Center",
    title: "Divisions or sub-brands inside one tenant",
    zone: "bc",
    row: "sites",
    support: "partial",
    personas: ["brand", "admin"],
    what: "A tenant gets exactly one Brand Center (in the primary geo), but that one site can hold more than one brand's fonts and themes.",
    gotcha:
      "One Brand Center per tenant is documented by Microsoft; multiple brands inside it is described by practitioners, not on the Learn page.",
    src: ["bcOverview", "sympmarc"],
  },
  {
    id: "bc-viva",
    short: "Branded Viva Connections / Teams app",
    title: "The SharePoint app in Teams wears the brand",
    zone: "bc",
    row: "teams",
    support: "strong",
    personas: ["intranet"],
    what: "Viva Connections and the SharePoint app in Teams render with Brand Center fonts and themes, so the intranet looks the same inside Teams.",
    src: ["bcFonts", "sympmarc"],
  },
  {
    id: "bc-gov",
    short: "Brand managers = site owners",
    title: "Delegation through plain SharePoint permissions",
    zone: "bc",
    row: "gov",
    support: "strong",
    personas: ["admin"],
    what: "A Global Admin turns it on (M365 admin center → Settings → Org settings → Brand center). After that, owners of the Brand Center site are the brand managers.",
    gotcha:
      "It needs the tenant's Public CDN switched on, and no Copilot licence is involved anywhere.",
    src: ["bcOverview"],
  },
  // ── Both / shared plumbing ──
  {
    id: "both-templates",
    short: "Org templates in File › New",
    title: "Approved .potx / .dotx / .xltx for everyone",
    zone: "both",
    row: "files",
    support: "strong",
    personas: ["brand", "creator"],
    what: "Templates in an Organization Asset Library template library show up under File › New › your organization. The same files can be referenced from a Brand Kit.",
    gotcha:
      "Putting the template in BOTH places makes the branded path the default path — the best lever you have, since nothing forces a kit.",
    src: ["oal", "bkOfficial"],
  },
  {
    id: "both-pptfonts",
    short: "Org fonts in PowerPoint for the web",
    title: "Brand fonts render in PowerPoint for the web",
    zone: "both",
    row: "files",
    support: "partial",
    personas: ["creator"],
    what: "Runs on the same org-assets infrastructure Brand Center sits on. E3/E5 customers can edit and display their org fonts in PowerPoint for the web.",
    gotcha: "Licence-gated (E3/E5) and web-only. Desktop users still need the fonts installed.",
    src: ["bcOverview", "pptWebFonts"],
  },
  {
    id: "both-images",
    short: "Approved images, linked into a kit",
    title: "One image library feeding both worlds",
    zone: "both",
    row: "slides",
    support: "partial",
    personas: ["brand", "admin"],
    what: "Images in the Organization Asset Library (Brand Center's own storage) can be linked into a Brand Kit without re-uploading. Copilot in PowerPoint then pulls from them.",
    gotcha:
      "Microsoft suggests 1,000+ images with good names, descriptions and tags. Retrieval quality depends on the metadata.",
    src: ["pptImages", "bkOfficial", "bcOverview"],
  },
  {
    id: "both-excel",
    short: "Copilot in Excel brands tables & charts",
    title: "The one Copilot skill that reads Brand Center",
    zone: "both",
    row: "docs",
    support: "partial",
    personas: ["creator"],
    what: "Copilot in Excel's Brand Kit skill formats tables and charts with approved colours, fonts and logos “using brand assets from Microsoft 365 Brand Center”. Rolled out mid-July to mid-August 2026.",
    gotcha:
      "Known only from a Message Center post (now expired), not product docs — so how it picks between Brand Center and a kit is unconfirmed.",
    src: ["mcExcel"],
  },
  {
    id: "both-sync",
    short: "One brand, two stores",
    title: "Nothing syncs them — you keep them aligned",
    zone: "both",
    row: "gov",
    support: "weak",
    personas: ["brand", "admin"],
    what: "There is no sync between Brand Center and Brand Kits. Same hex values, same logos, same fonts have to be entered in both by hand.",
    gotcha: "Drift here is silent: the intranet and the Copilot decks just start disagreeing.",
    src: ["sympmarc"],
  },
  // ── Copilot Brand Kit only ──
  {
    id: "bk-deck",
    short: "On-brand deck from a prompt",
    title: "Copilot in PowerPoint builds the deck on-brand",
    zone: "bk",
    row: "slides",
    support: "strong",
    personas: ["creator"],
    what: "In PowerPoint's Copilot pane: + → Select brand → pick a kit, then prompt. Copilot follows the kit's template layouts first, then layers its colours, fonts, images and voice on top.",
    gotcha:
      "Nothing is automatic until someone picks the kit, and there's no tenant setting for 'always use kit X'.",
    src: ["pptOnBrand", "bkOfficial"],
  },
  {
    id: "bk-review",
    short: "Brand Reviewer checks a deck",
    title: "Audit an existing deck against the kit",
    zone: "bk",
    row: "slides",
    support: "partial",
    personas: ["brand", "creator"],
    what: "Brand Reviewer (formerly Brand Checker) flags off-brand colours, fonts, logos and layouts in a PowerPoint deck.",
    gotcha:
      "PowerPoint only. Microsoft describes one-click fixes; practitioners on 2026 builds report a report-you-act-on, triggered by asking in the Copilot pane.",
    src: ["bkOfficial", "aguide"],
  },
  {
    id: "bk-dam",
    short: "Images from Templafy / a DAM",
    title: "Pull approved images from a third-party DAM",
    zone: "bk",
    row: "slides",
    support: "partial",
    personas: ["admin", "brand"],
    what: "Templafy (via its Microsoft Graph connector) and other supported DAMs can be linked into a kit so Copilot in PowerPoint uses those images.",
    gotcha: "An admin has to enable the Graph connector first.",
    src: ["pptImages", "bkOfficial"],
  },
  {
    id: "bk-word",
    short: "Word drafts with kit templates",
    title: "Copilot in Word, guided by the kit",
    zone: "bk",
    row: "docs",
    support: "partial",
    personas: ["creator"],
    what: "Kits accept .dotx templates and Word drafts can follow them.",
    gotcha:
      "In Copilot's Create tab, the Word and PowerPoint composers offer no brand selector at all — only the image composer does (hands-on, Sep 2026).",
    src: ["bkOfficial", "field"],
  },
  {
    id: "bk-voice",
    short: "Brand voice & tone in writing",
    title: "House voice, terminology, dos and don'ts",
    zone: "bk",
    row: "docs",
    support: "weak",
    personas: ["brand", "creator"],
    what: "Kits hold voice, tone, terminology and writing guidance. Brand Center has no equivalent at all — this is the only place verbal identity lives.",
    gotcha:
      "Strongest in PowerPoint; barely felt in Outlook. For strict tone, put the rules in a declarative agent's instructions too.",
    src: ["bkOfficial", "sympmarc"],
  },
  {
    id: "bk-images",
    short: "Branded posters, banners, images",
    title: "Copilot Create generates on-brand images",
    zone: "bk",
    row: "images",
    support: "strong",
    personas: ["creator"],
    what: "Official kits are available in Copilot's Create section for posters, banners and images, and in its design editor.",
    gotcha:
      "In testing, the kit visibly pulled generations toward the brand palette — but the selection had to be re-picked for every generation.",
    src: ["bkOfficial", "field"],
  },
  {
    id: "bk-policies",
    short: "Who may create & publish kits",
    title: "Two admin policies, ANDed together",
    zone: "bk",
    row: "gov",
    support: "strong",
    personas: ["admin"],
    what: "In the Apps admin center (config.office.com): “Elevated role for Brand Managers” grants Publish; “Restrict brand kit creation” limits who can create at all. Each takes a mail-enabled security group and up to 24 h.",
    gotcha:
      "A brand manager not also in the Restrict group can create nothing. Put brand managers in both.",
    src: ["ebm", "restrict"],
  },
  {
    id: "bk-tiers",
    short: "Personal → Shared → Official kits",
    title: "Three visibility tiers",
    zone: "bk",
    row: "gov",
    support: "partial",
    personas: ["brand", "creator"],
    what: "Personal (creator only), Shared (chosen groups), Official (everyone, on the Organization tab). Requires a Microsoft Copilot Premium licence per Microsoft Support.",
    gotcha:
      "A Personal kit is invisible to PowerPoint's Brand Template Library, which then claims your org has no kits at all (hands-on, Sep 2026).",
    src: ["bkOfficial", "field"],
  },
  {
    id: "bk-pdf",
    short: "Extract rules from a guidelines PDF",
    title: "Upload one brand-guide PDF, get rules out",
    zone: "bk",
    row: "gov",
    support: "weak",
    personas: ["brand"],
    what: "One PDF at a time; Copilot extracts palettes, typography, voice and logo guidance as a draft you must Save. Saved guidelines override existing kit values.",
    gotcha:
      "In testing it got every colour right and missed every logo. A third-party guide reports the upload was pulled from new kits on 30 Sep 2026 for rework.",
    src: ["bkGuidelines", "field", "aguide"],
  },
];

// ── Asset flow ──
export type NodeKind = "bc" | "oal" | "dam" | "bk" | "out";

export interface FlowNode {
  id: string;
  col: 0 | 1 | 2;
  kind: NodeKind;
  title: string;
  sub: string;
  detail: string;
  src: SourceKey[];
}

export const FLOW_NODES: FlowNode[] = [
  {
    id: "bc",
    col: 0,
    kind: "bc",
    title: "Brand Center app",
    sub: "fonts · colours · themes",
    detail:
      "One per tenant, primary geo only. Turned on by a Global Admin; needs Public CDN. Its assets sit in the Organization Asset Library underneath.",
    src: ["bcOverview"],
  },
  {
    id: "oal",
    col: 0,
    kind: "oal",
    title: "Org Asset Library",
    sub: "images · templates · fonts",
    detail:
      "SharePoint libraries registered tenant-wide. The storage under Brand Center, and something a Brand Kit can link to instead of copying.",
    src: ["oal", "bcOverview", "bkOfficial"],
  },
  {
    id: "dam",
    col: 0,
    kind: "dam",
    title: "Templafy / DAM",
    sub: "third-party image library",
    detail: "Linked into a Brand Kit through a Microsoft Graph connector an admin enables.",
    src: ["pptImages"],
  },
  {
    id: "bk",
    col: 1,
    kind: "bk",
    title: "Copilot Brand Kit",
    sub: "logos · palettes · voice · templates · rules",
    detail:
      "Lives in the Microsoft 365 Copilot app → Create → More → Brand kits. Personal, Shared or Official. The only store with verbal identity (voice, tone, terminology).",
    src: ["bkOfficial"],
  },
  {
    id: "o-sites",
    col: 2,
    kind: "out",
    title: "SharePoint sites",
    sub: "Change the look",
    detail: "Site owners choose from the approved fonts and themes.",
    src: ["bcFonts", "sympmarc"],
  },
  {
    id: "o-viva",
    col: 2,
    kind: "out",
    title: "Viva Connections / Teams",
    sub: "SharePoint app in Teams",
    detail: "Renders with Brand Center fonts and themes.",
    src: ["bcFonts"],
  },
  {
    id: "o-pptweb",
    col: 2,
    kind: "out",
    title: "PowerPoint for the web",
    sub: "org fonts (E3/E5)",
    detail: "Org fonts via the org-assets infrastructure.",
    src: ["pptWebFonts"],
  },
  {
    id: "o-new",
    col: 2,
    kind: "out",
    title: "Office › File › New",
    sub: "organization templates",
    detail: "Templates from the OAL template library appear for every user.",
    src: ["oal"],
  },
  {
    id: "o-excel",
    col: 2,
    kind: "out",
    title: "Copilot in Excel",
    sub: "brand-formatted tables & charts",
    detail:
      "Reported to read Brand Center assets (MC1430537). The only documented Brand Center → Copilot link.",
    src: ["mcExcel"],
  },
  {
    id: "o-ppt",
    col: 2,
    kind: "out",
    title: "Copilot in PowerPoint",
    sub: "+ → Select brand",
    detail: "Template first, then kit rules layered on. The deepest integration.",
    src: ["pptOnBrand"],
  },
  {
    id: "o-review",
    col: 2,
    kind: "out",
    title: "Brand Reviewer",
    sub: "PowerPoint only",
    detail: "Audits a deck against a chosen kit.",
    src: ["bkOfficial"],
  },
  {
    id: "o-create",
    col: 2,
    kind: "out",
    title: "Copilot Create",
    sub: "images · posters · banners",
    detail: "The only Create composer with a brand selector.",
    src: ["bkOfficial", "field"],
  },
  {
    id: "o-word",
    col: 2,
    kind: "out",
    title: "Copilot in Word / Outlook",
    sub: "templates · voice (light)",
    detail: "Templates help in Word; voice rules are weakly enforced in Outlook.",
    src: ["bkOfficial", "sympmarc"],
  },
];

export interface FlowEdge {
  from: string;
  to: string;
  firm: boolean; // false = partial or reported, drawn dashed
  label: string;
}

export const FLOW_EDGES: FlowEdge[] = [
  { from: "oal", to: "bc", firm: true, label: "stores Brand Center's assets" },
  { from: "bc", to: "o-sites", firm: true, label: "fonts & themes" },
  { from: "bc", to: "o-viva", firm: true, label: "fonts & themes" },
  { from: "bc", to: "o-excel", firm: false, label: "brand assets (Message Center)" },
  { from: "oal", to: "o-pptweb", firm: true, label: "org fonts" },
  { from: "oal", to: "o-new", firm: true, label: "templates" },
  { from: "oal", to: "bk", firm: true, label: "linked, not copied" },
  { from: "dam", to: "bk", firm: true, label: "Graph connector" },
  { from: "bk", to: "o-ppt", firm: true, label: "selected per deck" },
  { from: "bk", to: "o-review", firm: true, label: "audit against kit" },
  { from: "bk", to: "o-create", firm: true, label: "selected per image" },
  { from: "bk", to: "o-word", firm: false, label: "partial" },
];

// ── Side by side ──
export const COMPARE: { aspect: string; bc: string; bk: string }[] = [
  {
    aspect: "Job",
    bc: "How SharePoint, Viva Connections and Teams look",
    bk: "What Copilot generates — decks, docs, images",
  },
  {
    aspect: "Where",
    bc: "A designated SharePoint site (the Brand Center app)",
    bk: "Microsoft 365 Copilot app → Create → More → Brand kits",
  },
  {
    aspect: "How many",
    bc: "One per tenant, primary geo",
    bk: "Many; Personal, Shared or Official",
  },
  {
    aspect: "Turned on by",
    bc: "Global Admin in M365 admin center; Public CDN required",
    bk: "Available with the licence; two Apps admin center policies govern it",
  },
  {
    aspect: "Who edits",
    bc: "Owners of the Brand Center site",
    bk: "Brand managers (mail-enabled security group)",
  },
  {
    aspect: "Holds",
    bc: "Fonts, colours, themes; images via the OAL",
    bk: "Logos, palettes, type, templates, icons, photo rules, voice & tone, dos/don'ts",
  },
  {
    aspect: "Verbal identity",
    bc: "None",
    bk: "Voice, tone, terminology",
  },
  {
    aspect: "Licence",
    bc: "No Copilot licence needed",
    bk: "Microsoft Copilot Premium (per Microsoft Support)",
  },
  {
    aspect: "Can it be forced?",
    bc: "Offered to site owners; not imposed on existing sites",
    bk: "No — someone picks the kit each time",
  },
];

export const CHANGES: { date: string; label: string; src: SourceKey }[] = [
  {
    date: "2026-06-26",
    label: "PowerPoint Copilot brand images now come from Brand Kits (OAL & Templafy linkable)",
    src: "pptImages",
  },
  {
    date: "2026-07-17",
    label: "Copilot in Excel “Brand Kit skill” announced — reads Brand Center assets",
    src: "mcExcel",
  },
  {
    date: "2026-09-05",
    label: "Brand fonts docs updated",
    src: "bcFonts",
  },
  {
    date: "2026-09-30",
    label: "Guidelines-PDF upload reportedly pulled from new kits for rework",
    src: "aguide",
  },
];
