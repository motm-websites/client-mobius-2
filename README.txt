MOBIUS+ landing page - self-contained site
==========================================

Upload the site files to any web host with PHP (see section 1), or open
index.html directly from disk to view it. The live pages (index.html and
blog/) have no external dependencies: no CDNs, web font services,
analytics, build steps or third-party APIs. The enquiry form is handled by
send-mail.php in this folder. All paths are relative, so the site also
works from a sub-folder.

  index.html                 the home page (its CSS and JavaScript are inline)
  send-mail.php              enquiry form handler (PHP, built-in mail())
  blog/                      Insights: listing page (index.html) and 3 articles
  assets/                    hero image (Battery-Intelligence-in-the-Cloud.webp)
  assets/images/             logo (logo-trimmed.png); compliance.webp is used by demo/
  assets/new-images/         section photos (used by index.html and demo/)
  assets/blog-images/        article images (WebP; -800 versions for cards)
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
Fonts and uses root-absolute paths (/assets/..., /privacy-policy). Its
form also posts to send-mail.php. Leave it unpublished, or remove it, if
that is not wanted.

Search the files for "CLIENT:" to find the items to complete.


1. ENQUIRY FORM (send-mail.php) - SET UP BEFORE GOING LIVE
-----------------------------------------------------------
The homepage form sends enquiries by email through send-mail.php, using
PHP's built-in mail() function. No outside service is involved.

a) Hosting: PHP 7.4 or later with mail() enabled. Any standard shared
   hosting with PHP is suitable.

b) Email addresses: open send-mail.php and set, at the top:
     $to_email    where enquiries are delivered
     $from_email  the sender address; it MUST be an address on the
                  site's own domain (e.g. no-reply@your-domain.com)
   The visitor's email is set as Reply-To, so you can reply directly.

c) Delivery (keeping enquiries out of spam): ask your hosting provider to
   set up SPF and DKIM for the domain. If the host blocks mail(), the
   handler can be switched to the host's SMTP server.

d) Testing: the form does not send when index.html is opened directly from
   disk; it needs the site to run on a PHP server. Send a test enquiry
   after uploading and check it arrives.

e) Spam protection included:
     - honeypot: a hidden "website" field; if it is filled in, the
       handler reports success but sends nothing;
     - minimum time: submissions sent less than 3 seconds after the page
       loaded are rejected;
     - rate limit: at most 5 submissions per IP address per 10 minutes
       (stored in a small file in the server's temp folder; no database);
     - server-side validation of all fields, the same rules as the page.

   Rate limit: send-mail.php allows 5 submissions per visitor IP address
   per 10 minutes. If the site runs behind a proxy or CDN (for example
   Cloudflare), all visitors may appear to come from the same IP address.
   In that case, raise $rate_limit_max at the top of send-mail.php or ask
   your developer to read the real visitor IP from the proxy's header.

What the visitor sees: "Sending..." on the button while the form is sent,
the thank-you message when the email has been handed to the mail server,
or "Your enquiry could not be sent. Please try again." (with their entries
kept) if it fails. Without JavaScript the form posts normally and the page
shows the same messages after returning.

Form fields (9): name, email, organization, role, country, interest,
portfolio, challenge, consent. Required: name, email (valid address),
organization, role, country, interest (Insurance / OEM / Financing /
Compliance / Technology) and consent. Optional: portfolio, challenge.


2. CANONICAL URLS (every page)
------------------------------
Add <link rel="canonical"> with each page's live URL where the "CLIENT:"
comment is.
