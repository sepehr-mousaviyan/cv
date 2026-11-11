# Sepehr Mousaviyan — website and CV

Personal site for Seyed Sepehr Mousaviyan (PhD student, Cognitive Sciences, UC Irvine), served by GitHub Pages from `main`:
https://sepehr-mousaviyan.github.io/cv/

```
index.html, styles.css, script.js   the site (static, no build step)
resume/Sepehr_Mousaviyan_CV.tex     CV source (LaTeX)
resume/Sepehr_Mousaviyan_CV.pdf     compiled CV, linked from the site
archive/                            older CV drafts and the old package.json
```

## Edit
- Site text lives in `index.html`. Colors and fonts are the CSS variables at the top of `styles.css`.
- The hero spectrogram (two synthetic talkers; pointing at a harmonic highlights that voice) is in `script.js`.

## Rebuild the CV
```
cd resume && latexmk -pdf Sepehr_Mousaviyan_CV.tex && latexmk -c
```
Uses `fontawesome` icons when installed (Overleaf has it) and falls back to text labels otherwise. Lines marked `TODO` in the .tex need a fact check.

## Preview locally
```
python3 -m http.server 8000   # then open http://localhost:8000
```
