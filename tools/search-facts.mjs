// Facts for search engines, in the schema.org format Google reads. Only things that are true and visible on the site.
const LISTS = { projects: "Projects", apps: "Apps", services: "Services", about: "About" };

export function factsTag(site, { url, title, headline, description, layout, year, client, status, website, parent }) {
  const here = site.url + url;
  const studio = { "@id": `${site.url}/#studio` };
  const graph = [];

  if (url === "/" || url === "/about/" || url === "/about/contact/") {
    graph.push({
      "@type": "ProfessionalService", ...studio,
      name: site.name, url: `${site.url}/`, email: site.email,
      description: `An independent design studio in ${site.location}. Brand design, graphic design, web design, app development and analytics.`,
      logo: `${site.url}/apple-touch-icon.png`, image: `${site.url}/apple-touch-icon.png`,
      address: { "@type": "PostalAddress", addressLocality: site.location, addressCountry: "GB" },
      areaServed: site.region, sameAs: site.profiles,
    });
  }
  if (url === "/") {
    // This is what Google uses for the site's name above each result.
    graph.push({ "@type": "WebSite", "@id": `${site.url}/#website`, name: site.name, alternateName: "Metro Studio Newcastle", url: `${site.url}/`, inLanguage: "en-GB", publisher: studio });
  }
  if (layout === "layouts/service.njk") {
    graph.push({ "@type": "Service", name: title, description, url: here, areaServed: site.region, provider: { "@type": "ProfessionalService", ...studio, name: site.name, url: `${site.url}/` } });
  }
  if (layout === "layouts/project.njk") {
    graph.push({
      "@type": "CreativeWork", name: title, headline: headline || title, description, url: here,
      dateCreated: year ? String(year) : undefined, creator: { "@type": "Organization", ...studio, name: site.name, url: `${site.url}/` },
      ...(website && status !== "Concept" ? { about: { "@type": "Organization", name: client || title, url: website } } : {}),
    });
  }
  const section = url.split("/")[1];
  if (url !== "/") {
    const trail = [["Home", "/"]];
    if (LISTS[section] && url !== `/${section}/`) trail.push([LISTS[section], `/${section}/`]);
    if (parent) trail.push([parent.name, parent.url]);
    trail.push([title, url]);
    graph.push({ "@type": "BreadcrumbList", itemListElement: trail.map(([name, to], i) => ({ "@type": "ListItem", position: i + 1, name, item: site.url + to })) });
  }
  // "<" is escaped so text typed in the CMS can't end the tag early.
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>`;
}
