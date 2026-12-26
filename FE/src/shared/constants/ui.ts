export const COLORS = {
  PRIMARY: "#15803D",
  SECONDARY: "#747E76",
  ERROR: "#FF0000",
  BACKGROUND: "#F7FAF7",
  TEXT: "#1F2937",

  BLACK: "#16151C",

  // side bar
  // SIDEBAR_BG: "#C4DAEB",
  SIDEBAR_BG: "#1D2630",

  BORDER: "#CCC",

  ORANGE: "#FF5400",
};

export const FONT_SIZES = {
  SMALL: ".75rem",
  MEDIUM: "1rem",
  LARGE: "1.125rem",
};

export const TAG_COLORS = [
  "magenta",
  "red",
  "volcano",
  "orange",
  "gold",
  "lime",
  "green",
  "cyan",
  "blue",
  "geekblue",
  "purple",
];

export const CSS = {
  container: {
    // padding: "20px",
    border: ".5px solid #EAEAEA",
    borderRadius: "8px",
    backgroundColor: "#FFF",
  },
  center_column: {
    onHeaderCell: () => ({
      style: {
        position: "relative",
        textAlign: "center",
        borderRightWidth: 0.5,
        borderStyle: "solid",
        borderColor: "#EAEAEA",
      },
    }),
    ellipsis: true,
  },
};

export const CLASSNAME = {
  table: `
    table-h-full
    no-radius-table
    table-custom-row
    `,
  detailTable: `
    table-h-full
    no-radius-table
    table-custom-row
    product-table
    highlight-table
    order-detail-table
    `,
  inputHeight: "h-9",
};

export const HEIGHT = {
  input: 36,
};
