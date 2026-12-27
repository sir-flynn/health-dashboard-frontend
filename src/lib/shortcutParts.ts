/** One search in the Shortcut, and the lines its results go on. The server splits the report on the headings. */
export interface ShortcutPart {
  search: string;
  extra?: string;
  fields: { heading: string; detail: string }[];
}

const DATE = "Start Date";

export const HEART: ShortcutPart = {
  search: "Heart Rate",
  fields: [
    { heading: "HEART DATES", detail: DATE },
    { heading: "HEART VALUES", detail: "Value" },
  ],
};

export const OTHERS: ShortcutPart[] = [
  {
    search: "Walking + Running Distance",
    extra: "This shows your last run on the home page. It finds runs of at least 1.5 km, faster than about 8:45 a km. Slower ones only come in through a Health export. Also add a filter for Source, and pick your watch.",
    fields: [
      { heading: "DISTANCE STARTS", detail: DATE },
      { heading: "DISTANCE ENDS", detail: "End Date" },
      { heading: "DISTANCE VALUES", detail: "Value" },
      { heading: "DISTANCE UNITS", detail: "Unit" },
    ],
  },
  {
    search: "Sleep",
    fields: [
      { heading: "SLEEP STARTS", detail: DATE },
      { heading: "SLEEP ENDS", detail: "End Date" },
      { heading: "SLEEP VALUES", detail: "Value" },
    ],
  },
  {
    search: "Resting Heart Rate",
    fields: [
      { heading: "RESTING DATES", detail: DATE },
      { heading: "RESTING VALUES", detail: "Value" },
    ],
  },
  {
    search: "Weight",
    fields: [
      { heading: "WEIGHT DATES", detail: DATE },
      { heading: "WEIGHT VALUES", detail: "Value" },
      { heading: "WEIGHT UNITS", detail: "Unit" },
    ],
  },
  {
    search: "Active Energy",
    extra: "Also add a filter for Source, and pick your watch.",
    fields: [
      { heading: "ENERGY DATES", detail: DATE },
      { heading: "ENERGY VALUES", detail: "Value" },
      { heading: "ENERGY UNITS", detail: "Unit" },
    ],
  },
];

export function pasteText(part: ShortcutPart): string {
  return part.fields.map((field) => `${field.heading} `).join("\n");
}
