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
  blog/                      Insights: listing page (index.html) and 3 articles,
                             one HTML file per article
  blog/_template.html        starting point for a new article (see section 3)
  assets/                    hero image (Battery-Intelligence-in-the-Cloud.webp)
  assets/images/             logo (logo-trimmed.png); compliance.webp is used by demo/
  assets/new-images/         section photos (used by index.html and demo/)
  assets/blog-images/        article images (WebP; -800 versions for cards)
  assets/css/blog.css        shared styles for every blog page (colours, spacing
                             and widths are set at the top of the file)
  assets/js/blog.js          shared behaviour for every blog page (reading progress,
                             "On this page", category filters)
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
form sends the old fields, which send-mail.php no longer accepts. Leave it
unpublished, or remove it.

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
   The subject is "New MOBIUS+ enquiry: <enquiry type>", e.g.
   "New MOBIUS+ enquiry: Request a demo" (the first part is $subject).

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

Form fields (8): enquiry_type, name, email, organization, role, country,
challenge, consent. Required: enquiry_type ("How can we help?": Get in
touch with the MOBIUS+ team (default) / Request a demo / Request a
conversation / Request a business value consultation / Connect with our
experts), name, email (valid address), organization,
role, country and consent. Optional: challenge. The email lists the
enquiry type first.

One form for every call to action: buttons and links go to index.html#contact.
To pre-select "How can we help?", add data-enquiry="demo" (or conversation,
consultation, experts) to a button on the homepage, or link from another
page to index.html?enquiry=demo#contact (blog pages: ../index.html?...).
Any other value is ignored.


2. CANONICAL URLS (every page)
------------------------------
Add <link rel="canonical"> with each page's live URL where the "CLIENT:"
comment is.


3. HOW TO ADD A NEW BLOG
------------------------
Every blog page uses the same two files, assets/css/blog.css and
assets/js/blog.js. No CSS or JavaScript changes are needed to add an
article; everything is shared.

1. Copy blog/_template.html and rename it, e.g. blog/my-new-article.html
   (lowercase letters, numbers and hyphens).

2. Open the copy and fill in every placeholder marked "EDIT:" (title,
   description, Open Graph tags, structured data, date, read time,
   category, image, article body, closing call to action). Then delete
   the line <meta name="robots" content="noindex, nofollow">; it is only
   there so the template itself is never indexed. Add the canonical URL
   where the "CLIENT:" comment is.
   - Write the article body with ordinary <h2>, <h3>, <p>, <ul> and <ol>
     tags. "On this page" is built automatically from the <h2>/<h3>
     headings.
   - A paragraph that starts with a bold label (<p><strong>Label.</strong>
     ...) is shown as a card; a numbered list is shown as steps.
   - Put the closing "How MOBIUS+ supports..." section inside
     <section class="post-highlight"> ... </section>.
   - Source markers [1] link to the matching id="source-1" in Sources.

3. Put the image in assets/blog-images/ (1920 x 1080 recommended) and add
   two WebP versions: the full size (my-new-article.webp) and an 800-pixel
   wide version (my-new-article-800.webp). Set the image's width and
   height in the page to the full-size image's real size.

4. Add a card for it in blog/index.html: copy a whole <li> ... </li> card
   block, put it FIRST in the list (the first card is shown large as the
   newest article) and update its image, category, title, excerpt, date,
   read time and link. Set data-category on the <li> to the category
   (e.g. data-category="Compliance"); the filter buttons are built from
   these values, so a new category gets its own button automatically.
   Give the title a unique id (ins-4, ins-5, ...) and use the same id in
   aria-describedby on its "Read article" link.
   If it should also appear on the homepage, add the same card to the
   Insights section of index.html (paths there start with assets/... and
   blog/... instead of ../).

5. If wanted, add it to the "More insights" cards at the end of related
   articles (copy a card from blog/index.html and change <h2 class=
   "ins-title"> to <h3 class="ins-title">).
