# sepehr-mousaviyan.github.io/cv

Personal website. Static, no build step. CV source: `cv.tex`.

## Write a blog post
1. Add `blog/posts/<slug>.md` (Markdown). Put images in `blog/posts/` and link them as `![caption](posts/figure.png)`.
2. Add an entry to `blog/posts.json`:
   ```json
   [{ "slug": "my-first-post", "title": "My first post", "date": "2026-12-10", "summary": "One line." }]
   ```
3. Commit and push. The "blog" link on the home page appears once there is at least one post.
