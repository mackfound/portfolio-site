# mdoyle.dev

One page, built with Astro and TypeScript into static files. Every deploy is signed, so anyone can check that the files they received are the ones I published. [mdoyle.dev/verify](https://mdoyle.dev/verify/) has the steps.

Signing key fingerprint:

```
SHA256:2QUdMBNRwfItMvco1pqZSUlca3rbyeQebLRGeOLCgHs mdoyle-site signing (ED25519)
```

## Editing

All the words on the front page, and the big sentence on `/verify/`, are in `src/copy.ts`. The résumé is `public/assets/media/michael-doyle-resume.pdf`; replace the file and keep the name.

```sh
fnm use --install-if-missing   # or: nvm install
npm ci
npm run dev
npm test
```

## Publishing

```sh
npm run deploy:dry-run   # rehearses everything with a throwaway key
./deploy.sh              # from main, on the laptop with the key
```

A build made any other way says "Unsigned preview" at the bottom.
