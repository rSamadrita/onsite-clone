// CRA development-only proxy; preserve the browser Origin for the API's CSRF check.
const { createProxyMiddleware } = require("http-proxy-middleware");
module.exports = (app) => {
  app.use(
    "/api",
    createProxyMiddleware({
      target: "http://localhost:4000",
      changeOrigin: false,
    }),
  );
};
