MOBIUS+ landing page - self-contained static site
==================================================

Upload the site files to any static web server, or open index.html
directly from disk. The live pages (index.html and blog/) have no external
dependencies: no CDNs, web font services, analytics, build steps or
third-party APIs. All their paths are relative, so they also work from a
sub-folder.

  index.html                 the home page (its CSS and JavaScript are inline)
  blog/                      Insights: listing page (index.html) and 3 articles
  assets/                    hero image (Battery-Intelligence-in-the-Cloud.webp)
  assets/images/             logo (logo-trimmed.png); compliance.webp is used by demo/
  assets/new-images/         section photos (used by index.html and demo/)
  assets/blog/               abstract article illustrations (SVG)
  assets/css/blog.css        shared styles for the blog pages
  assets/fonts/              Manrope and Inter (WOFF2, latin + latin-ext)
  assets/fonts/LICENSES/     SIL Open Font License 1.1 for both fonts
  assets/legal/              Tata Elxsi Privacy Policy and Cookie Policy (PDF);
                             linked from the footer and the enquiry form
  demo/                      previous version of the page, kept for reference
                             (marked noindex, nofollow; not linked from any page)

The articles link to their published sources (EUR-Lex, European
Commission, MoRTH, IEA and others). Those are ordinary links for readers;
nothing is loaded from them.

Note on demo/: unlike the live pages, demo/index.html still loads Google
Fonts, uses root-absolute paths (/assets/..., /privacy-policy) and sends
its form to the previous agency lead endpoint. Leave it unpublished, or
remove it, if that is not wanted.

Search the .html files for "CLIENT:" to find the items to complete.


1. CONTACT FORM (index.html) - ACTION REQUIRED
-----------------------------------------------
IMPORTANT: the homepage form does NOT send enquiries anywhere. It only
checks the fields and shows the thank-you message. No enquiry is delivered
until you connect it to your own server-side handler or email service.

The form is <form id="consultation-form" action="" method="post">. Either
set its action to your handler's URL, or send the data from the submit
script (see the "CLIENT:" comment in that script).

Field names (9):
  name          text      required
  email         email     required, must be a valid email address
  organization  text      required
  role          text      required
  country       text      required
  interest      select    required (Insurance / OEM / Financing /
                          Compliance / Technology)
  portfolio     select    optional (portfolio size band)
  challenge     textarea  optional
  consent       checkbox  required (privacy consent)

CORS: if your handler is on a different domain from the website and you
send the data with JavaScript (fetch), the handler must allow the
website's domain (Access-Control-Allow-Origin) and the Content-Type header
you send. A plain HTML form post (action + method) does not need CORS.

Success and error handling:
  - Invalid or missing fields already show an error message and move focus
    to the first problem; nothing is sent.
  - Show the existing success (thank-you) message only after your handler
    confirms the enquiry was received.
  - If the handler fails or cannot be reached, show an error message and
    keep the visitor's entries so they can try again.
  - Validate the data again on the server; browser checks can be bypassed.

Spam protection: there is none at the moment. We recommend adding a
honeypot field or a captcha service before going live.


2. CANONICAL URLS (every page)
------------------------------
Add <link rel="canonical"> with each page's live URL where the "CLIENT:"
comment is.
