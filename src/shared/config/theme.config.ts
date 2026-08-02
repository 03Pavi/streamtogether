import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#e50914", // PlayTogether Red
    },
    secondary: {
      main: "#ffffff",
    },
    background: {
      default: "#141414", // PlayTogether Dark Black
      paper: "#181818", // Dark Grey for Cards/Modals
    },
    text: {
      primary: "#ffffff",
      secondary: "#aaaaaa",
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica Neue", Arial, sans-serif',
  },
});

export default theme;
