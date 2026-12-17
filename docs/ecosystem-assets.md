# Ecosystem assets

`ecosystem.lock.json` pins the source revisions and SHA256 digests for the
unmodified files consumed locally. `node scripts/check-ecosystem.mjs` checks
the copies, ordered destinations and Bernstein's two sibling links before a
build can replace the existing output. Builds never fetch these assets.

- The ordered link data and Roplu mark come from
  [sipyourdrink-ltd/design at 24b2f73](https://github.com/sipyourdrink-ltd/design/tree/24b2f73e120b9433be199fda70940d333efebe36),
  under Apache 2.0.
- The Yople mark is its `static/favicon.svg` from
  [sipyourdrink-ltd/yople at e273bd0](https://github.com/sipyourdrink-ltd/yople/blob/e273bd04b671e022e79ecf4f840ec6eb862d0b87/static/favicon.svg),
  under Apache 2.0.

The marks identify their respective projects. Their existing names, artwork
and colors are preserved. Update the copies and lock together after reviewing
the corresponding source revision, then run the check and site tests.
