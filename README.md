# Bingqiao Gu — Academic Homepage

Bilingual React / TypeScript academic homepage: https://naproxen-network.github.io/

Source is in `website/`. The root contains the production build for GitHub Pages (main branch, root directory).

## Update

```sh
cd website
npm ci
npm run build
cd ..
python3 scripts/publish-build.py
```

Commit and push the updated source and root build together. Paper links point to publisher pages; only the explicitly requested `hyholic/main.pdf` is included. Other paper PDFs remain excluded.

The standalone reader at `/hyholic/` hosts the supplementary proofs in Appendix D. The official version is forthcoming. When replacing `website/public/hyholic/main.pdf`, update the PDF links and iframe in the adjacent `index.html` with the first eight hexadecimal digits of the new file's SHA-256 digest as the `v` parameter.
