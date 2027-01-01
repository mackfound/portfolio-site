// Every word on the front page. Edit here; nothing else needs to change.

export const site = {
  name: "Michael Doyle",
  url: "https://mdoyle.dev",
  email: "contact@mdoyle.dev",
  description:
    "Michael Doyle is a sophomore studying computer engineering at Notre Dame, with a focus in hardware security research.",
  repo: "https://github.com/mackfound/portfolio-site",
};

export const intro =
  "I’m a sophomore studying computer engineering at Notre Dame, with a focus in hardware security research. Currently that looks like confidential VMs, the cloud machines that keep their memory private from the company hosting them.";

export const verify = {
  /** The big sentence on /verify/. It is also served as a signed file, which the page checks it against. */
  sentence: "I signed every word of this.",
  /** What "Change a letter" turns it into. */
  tampered: "Q signed every word of this.",
  status: {
    waiting: "Checking my signature.",
    signed: "Your browser checked my signature on this sentence.",
    changed: "That isn’t what I signed.",
    weak: "This is the sentence I signed, but your browser is too old to check the signature itself.",
    unsigned: "This copy of the site isn’t signed.",
    wrong: "The signature on this copy of the site isn’t mine.",
  },
  change: "Change a letter",
  restore: "Put it back",
};

export interface Link {
  label: string;
  href: string;
}

export const resume: Link = { label: "Résumé", href: "/assets/media/michael-doyle-resume.pdf" };

export const profiles: Link[] = [
  { label: "GitHub", href: "https://github.com/mackfound" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/mdoyle29" },
];

export interface Work {
  title: string;
  /** Who it was with. `me` is set in bold. */
  credit: { before: string; me?: string; after?: string };
  text: string;
  links: Link[];
}

export const work: Work[] = [
  {
    title: "Vordr: Verifiable, Scalable and Unlinkable Remote Attestation for Confidential Virtual Machines",
    credit: {
      before: "Nirajan Koirala, Micah Brody, Jihye Kim, Hyunok Oh, ",
      me: "Michael Doyle",
      after: ", Aleksander Wrobel, Taeho Jung. Preprint, 2026.",
    },
    text: "An attestation framework to continuously check that a confidential VM can be trusted, even after it’s been updated. My work on Google Cloud’s physical machine allocation appears in the appendix, where I measured the frequency of host reuse, finding that 23 of my VMs ran on only 15 separate machines.",
    links: [
      { label: "Paper", href: "https://eprint.iacr.org/2026/1472" },
      { label: "Scripts and data", href: "https://github.com/mackfound/md-dsp/tree/main/colocation" },
    ],
  },
  {
    title: "Python FPGA workflow for RadioHound",
    credit: { before: "Notre Dame Wireless Institute" },
    text: "A way to write FPGA modules in Python via AmaranthHDL instead of Verilog, made for the institute’s distributed spectrum sensing network. I tested it on real hardware, an ADALM2000, with an oscilloscope and Vivado.",
    links: [
      { label: "Paper", href: "/assets/media/pythonic-hdl-workflows-paper.pdf" },
      { label: "Code", href: "https://github.com/mackfound/amaranthHDL-blinky" },
    ],
  },
  {
    title: "Passagework",
    credit: { before: "Web app" },
    text: "A practice tool for musicians that loops part of a recording and slows it down without changing the pitch.",
    links: [
      { label: "Open it", href: "https://passagework.us" },
      { label: "Code", href: "https://github.com/mackfound/passagework" },
    ],
  },
];

export const writing: (Link & { outlet: string })[] = [
  {
    label: "No easy path upward",
    outlet: "The Wall Street Journal, Future View",
    href: "https://www.wsj.com/opinion/what-does-the-u-s-operation-in-venezuela-mean-6a297227",
  },
  {
    label: "How to consume more than you create",
    outlet: "The Observer",
    href: "https://www.ndsmcobserver.com/article/how-to-consume-more-than-you-create-20261104",
  },
  {
    label: "Passion and the myth of opportunity",
    outlet: "The Observer",
    href: "https://www.ndsmcobserver.com/article/passion-and-the-myth-of-opportunity-20261008",
  },
  {
    label: "Do you really have enough time?",
    outlet: "The Observer",
    href: "https://www.ndsmcobserver.com/article/do-you-really-have-enough-time-20260331",
  },
];
