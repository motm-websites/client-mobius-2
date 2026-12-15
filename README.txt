MOBIUS+ landing page - self-contained static site
=================================================

The site is plain HTML, CSS and JavaScript with no server-side code, so it
can be hosted on AWS S3 + CloudFront (section 2) or any static host, or
opened directly from disk. The live pages (index.html and blog/) have no
external dependencies: no CDNs, web font services, analytics, build steps
or third-party APIs. All paths are relative, so the site also works from a
sub-folder.

  index.html                 the home page (its CSS and JavaScript are inline)
  favicon.ico                browser tab icon (16 and 32 px); browsers request
                             /favicon.ico automatically
  blog/                      Insights: listing page (index.html) and 3 articles,
                             one HTML file per article
  blog/_template.html        starting point for a new article (see section 4);
                             not uploaded to the live site
  assets/                    hero image (Battery-Intelligence-in-the-Cloud.webp)
  assets/images/             logo (logo-trimmed.png); favicons (favicon-32.png,
                             favicon-180.png = Apple touch icon, favicon-192.png,
                             favicon-512.png), made from Mobius-Favicon.png;
                             compliance.webp is used by demo/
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
                             only. DO NOT UPLOAD demo/ to S3 (see below).

The articles link to their published sources (EUR-Lex, European
Commission, MoRTH, IEA and others). Those are ordinary links for readers;
nothing is loaded from them.

Note on demo/ - DO NOT UPLOAD IT: demo/index.html is the old page, kept
unchanged for reference. It loads Google Fonts, uses root-absolute paths
(/assets/..., /privacy-policy) and its form still posts to the old PHP
form handler, which has been removed from the site. On S3 + CloudFront
its form can never send: every submission shows "Your enquiry could not be
sent. Please try again." Keep demo/ out of the bucket.

Search the files for "CLIENT:" to find the items to complete.


1. ENQUIRY FORM (opens the visitor's email app)
-----------------------------------------------
How it works: when a visitor completes the form on the homepage and presses
the button, their own email app opens with a new email that is ready to
send: To products@tataelxsi.co.in, subject "MOBIUS+ enquiry: <option>"
(the "How can we help?" choice), and every field in the body:

  Enquiry type, Name, Work email, Organization, Role, Country,
  Business challenge, Privacy consent: Yes

The visitor must press Send in their email app. The page then shows:
"Your email app should now open with your enquiry. Please press Send to
complete it." and, below it, "If your email app did not open, email us at
products@tataelxsi.co.in" with a "Copy enquiry" button that copies the
full subject and body. The form keeps its data, so the visitor can try
again. The address is also shown beside the form ("Email us"), with a
"Copy email" button.

To change the address: update TO_EMAIL in the contact form script in
index.html, and the "Email us" panel beside the form (the link, the
visible address and data-copy on the "Copy email" button). Search
index.html for products@tataelxsi.co.in.

Limits:
  - It needs an email app (Outlook, Apple Mail, Gmail set as the
    browser's mail handler, etc.). Visitors without one can use
    "Copy enquiry" or "Copy email" and write from webmail.
  - The website cannot confirm that the email was sent; that happens in
    the visitor's email app.
  - Business challenge is limited to 1,000 characters (with a live
    counter). The whole mailto: link is kept under about 1,800
    characters; if a very long or non-Latin text would exceed that, the
    end of Business challenge is shortened and marked with "...".
    "Copy enquiry" always copies the full text.
  - No spam protection is needed: the website itself sends nothing.

Form fields: How can we help? (Get in touch with the MOBIUS+ team
(default) / Request a demo / Request a conversation / Request a business
value consultation / Connect with our experts), Name, Work email,
Organization, Role, Country, Business challenge (optional), privacy
consent. All except Business challenge are required; the page checks
them before the email app opens.

One form for every call to action: buttons and links go to index.html#contact.
To pre-select "How can we help?", add data-enquiry="demo" (or conversation,
consultation, experts) to a button on the homepage, or link from another
page to index.html?enquiry=demo#contact (blog pages: ../index.html?...).
Any other value is ignored.


2. HOSTING ON AWS S3 + CLOUDFRONT
---------------------------------
a) What to upload. Upload ONLY the site files to the S3 bucket:

     index.html
     favicon.ico
     blog/        (but NOT blog/_template.html)
     assets/

   Do NOT upload: .git/, .gitignore, Content/, demo/, README.txt,
   blog/_template.html. S3 serves every uploaded file to anyone, so
   anything else in the bucket becomes public.

   Example with the AWS CLI (replace BUCKET; run from this folder). HTML
   gets a short cache time, everything else a long one:

     aws s3 sync . s3://BUCKET --delete \
       --exclude "*" --include "index.html" --include "blog/*" \
       --exclude "blog/_template.html" \
       --cache-control "public, max-age=300" --content-type "text/html; charset=utf-8"
     aws s3 sync . s3://BUCKET \
       --exclude "*" --include "favicon.ico" --include "assets/*" \
       --cache-control "public, max-age=2592000"

   (The first command also deletes files from the bucket that are no
   longer in this folder; check it with --dryrun first.)

b) CloudFront distribution:
     - Origin: the S3 bucket (its REST endpoint, not the "website"
       endpoint), with Origin Access Control (OAC). Keep the bucket
       private: Block Public Access ON, and a bucket policy that allows
       only this distribution (CloudFront offers to add it).
     - Viewer protocol policy: Redirect HTTP to HTTPS.
     - Default root object: index.html.
     - Allowed HTTP methods: GET, HEAD.
     - Cache policy: CachingOptimized (managed). It uses the
       Cache-Control set on each file in a): HTML 5 minutes, assets 30
       days. Assets do not change name when they change, so after
       replacing an image, CSS or JS file, create an invalidation for it
       (e.g. /assets/css/blog.css) or for /*.
     - Compress objects automatically: Yes.
     - Response headers policy: the security headers in c).

c) Security headers. In CloudFront > Policies > Response headers, create a
   custom policy (e.g. "mobius-security-headers") with these values, tick
   "Origin override" for each, and attach it to the distribution's
   default behaviour:

   Security headers section:
     Strict-Transport-Security:  max-age 31536000 (seconds); leave
                                 includeSubDomains and preload unticked
                                 unless every subdomain uses HTTPS.
                                 (Optionally start with 300 for a day,
                                 then raise to 31536000.)
     Content-Type-Options:       nosniff
     Frame-Options:              DENY
     Referrer-Policy:            strict-origin-when-cross-origin
     Content-Security-Policy:
       default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'self' mailto:; frame-ancestors 'none'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests

   Custom headers section:
     Permissions-Policy:
       camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), browsing-topics=()

   The resulting response headers are:
     Content-Security-Policy: (the value above)
     X-Content-Type-Options: nosniff
     Referrer-Policy: strict-origin-when-cross-origin
     X-Frame-Options: DENY
     Permissions-Policy: (the value above)
     Strict-Transport-Security: max-age=31536000

   Why 'unsafe-inline': index.html keeps its CSS and JavaScript inline
   (the blog pages use only the shared files in assets/). data: is needed
   for the small SVG icons written into the CSS.

d) After the first upload, open the site in a private window and check:
   the homepage and a blog page load, the favicon shows in the tab, the
   form opens the email app, and https://YOUR-DOMAIN/demo/index.html and
   https://YOUR-DOMAIN/README.txt return an error (not the file).


3. CANONICAL URLS (every page)
------------------------------
Add <link rel="canonical"> with each page's live URL where the "CLIENT:"
comment is.


4. HOW TO ADD A NEW BLOG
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
