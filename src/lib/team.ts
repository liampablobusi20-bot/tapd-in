// The people shown in "Meet the team" on the homepage. First names only (the team are students).
// To add a photo: put a square-ish image in public/team/ (e.g. public/team/liam.jpg) and set photo: "/team/liam.jpg".

export type TeamMember = {
  name: string;
  title: string;
  about: string;
  roles: string[];
  email: string;
  photo?: string;
};

export const TEAM: TeamMember[] = [
  {
    name: "Liam",
    email: "liamotapdin@gmail.com",
    title: "Founder",
    about:
      "Started Tapd In to give small businesses the kind of software big companies take for granted. Builds the tools, works with every client from the first call, and keeps everything simple to use.",
    roles: ["Software creation", "Head of Operations", "Consumer Relations"],
    photo: "/team/liam.jpg",
  },
  {
    name: "Jacob",
    email: "jacobutapdin@gmail.com",
    title: "Chief Sales Officer",
    about:
      "The first person most clients talk to. Learns how each business really runs, finds where time gets lost, and makes sure every project starts with a clear plan both sides agree on.",
    roles: ["Outreach", "Client calls", "Proposals"],
    photo: "/team/jacob.jpg",
  },
  {
    name: "Lincoln",
    email: "lincolndtapdin@gmail.com",
    title: "Chief Financial Officer",
    about:
      "Keeps Tapd In's numbers honest and its pricing fair. Handles billing, budgets and usage-based pricing, so clients only pay for what they actually use.",
    roles: ["Billing", "Pricing", "Budgets"],
    photo: "/team/lincoln.jpg",
  },
];

// The team section (and its menu link) stays hidden until every name is filled in.
export const TEAM_READY = TEAM.every((m) => !m.name.startsWith("NAME_"));
