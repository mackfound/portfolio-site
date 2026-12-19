---
layout: base.njk
title: Verify
description: "How to check that every page on mdoyle.dev was signed by Michael Doyle's key and arrived unchanged, using OpenSSH and a published manifest."
---
{#- Key values fall back to copy slots so deploy refuses until the key exists (P5). -#}
{%- set fingerprint = site.keyFingerprint or "TODO-COPY(verify-fingerprint)" -%}
{%- set signersLine = signing.allowedSigners or "TODO-COPY(verify-allowed-signers)" -%}
{#- The allowed_signers line is too wide for one line of code, so the echo below
    takes it as three quoted pieces (principal and options, key, comment), which
    echo joins with single spaces back into the exact line. -#}
{%- set sp = signersLine.split(" ") -%}
# Verify

Every page on this site is signed. When I publish, a script hashes every file the site serves (pages, stylesheets, and fonts) into a manifest, and I sign that manifest with an SSH key that never leaves my laptop. The footer of every page shows the commit it was built from and the key that signed it.

My research is on attestation, which asks a machine to prove what it’s running, and signing this site is a small version of the same idea.

## Signing key

<div class="verify-key">
{% if site.keyFingerprint %}<figure class="art"><pre aria-hidden="true">{{ site.keyFingerprint | randomart }}</pre><figcaption>Signing key · ED25519</figcaption></figure>{% endif %}
<div>
<dl class="facts">
  <dt>Fingerprint</dt><dd><code>{{ fingerprint }}</code></dd>
  {% if site.links.github %}<dt>Also on</dt><dd><a href="{{ site.links.github }}">GitHub →</a></dd>{% endif %}
</dl>
<p>Don’t take this page’s word for the key. The same fingerprint is on my GitHub profile, so check that the two agree before trusting either.</p>
</div>
</div>

## 1. Verify the manifest

```sh
curl -fsSLO {{ site.url }}/manifest.txt
curl -fsSLO {{ site.url }}/manifest.txt.sig
echo '{{ sp[0] | safe }} {{ sp[1] | safe }}' \
  '{{ sp[2] | safe }} {{ sp[3] | safe }}' \
  '{{ sp.slice(4).join(" ") | safe }}' > allowed_signers
ssh-keygen -Y verify -f allowed_signers -I michael -n mdoyle-site \
  -s manifest.txt.sig < manifest.txt
```

A good signature prints a line starting `Good "mdoyle-site" signature for michael`, ending in the fingerprint above. `ssh-keygen -Y` needs OpenSSH 8.1 or later.

## 2. Check a page

```sh
curl -fsSL {{ site.url }}/ | shasum -a 256
grep ' /index.html$' manifest.txt
```

The two hashes should match. To check another page, change both paths: `/writing/` is listed as `/writing/index.html`. On Linux, use `sha256sum` in place of `shasum -a 256`.

If the hashes match, the bytes you received are the ones I signed. The check can’t tell you whether the site was built from its public source code, or whether my laptop was compromised.
