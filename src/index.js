import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

import { Provider } from "react-redux";
import { store } from "./redux/store";

import "./styles/globals.css";
import "./styles/variables.css";
import "./styles/responsive.css";
import "./styles/workspace.css";
import "./styles/colorful.css";

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <Provider store={store}>
    <App />
  </Provider>,
);
