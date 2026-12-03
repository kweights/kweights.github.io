// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import { sidebar } from "./src/sidebar.mjs";

export default defineConfig({
  site: "https://kweights.github.io",
  trailingSlash: "ignore",
  integrations: [
    starlight({
      title: "kweights",
      description:
        "Load Hugging Face models into Kubernetes and OpenShift AI, verified and ready to serve.",
      logo: {
        light: "./src/assets/logo.svg",
        dark: "./src/assets/logo-dark.svg",
        replacesTitle: true,
      },
      favicon: "/favicon.svg",
      head: [
        {
          tag: "link",
          attrs: { rel: "icon", href: "/favicon-32.png", sizes: "32x32", type: "image/png" },
        },
        { tag: "link", attrs: { rel: "apple-touch-icon", href: "/favicon-192.png" } },
        {
          tag: "meta",
          attrs: { property: "og:image", content: "https://kweights.github.io/social-preview.png" },
        },
        { tag: "meta", attrs: { property: "og:image:width", content: "1280" } },
        { tag: "meta", attrs: { property: "og:image:height", content: "640" } },
      ],
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/kweights/kweights" }],
      editLink: {
        baseUrl: "https://github.com/kweights/kweights.github.io/edit/main/",
      },
      customCss: ["./src/styles/starlight.css"],
      sidebar,
      lastUpdated: false,
      pagination: true,
    }),
  ],
});
