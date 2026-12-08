MOBIUS+ landing page - self-contained static site
==================================================

Upload the site files to any static web server, or open index.html
directly from disk. There are no external dependencies: no CDNs, web font
services, analytics, build steps or third-party APIs. All paths are
relative, so the site also works from a sub-folder.

  index.html                 the home page (its CSS and JavaScript are inline)
  blog/                      Insights: listing page (index.html) and 3 articles
  assets/                    images used by the pages
  assets/blog/               abstract article illustrations (SVG)
  assets/css/blog.css        shared styles for the blog pages
  assets/fonts/              Manrope and Inter (WOFF2, latin + latin-ext)
  assets/fonts/LICENSES/     SIL Open Font License 1.1 for both fonts
  assets/legal/              Tata Elxsi Privacy Policy and Cookie Policy (PDF);
                             linked from the footer and the enquiry form

The articles link to their published sources (EUR-Lex, European
Commission, MoRTH, IEA and others). Those are ordinary links for readers;
nothing is loaded from them.

Search the .html files for "CLIENT:" to find the items to complete:

1. Contact form (index.html) - connect it to your own server-side handler
   or email service. It currently validates the fields and shows the
   thank-you message, but does not send the data anywhere. Field names:
   name, email, organization, role, country, interest, portfolio,
   challenge, consent.
2. Canonical URLs (every page) - add <link rel="canonical"> with each
   page's live URL.
