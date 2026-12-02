import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/analizar", "/editor", "/terminos", "/privacidad", "/reclamaciones"].map((path) => ({
    url: `${siteUrl()}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : path === "/analizar" ? 0.9 : 0.3,
  }));
}
