# ¿Salimos?

A one-page invite. **Sí** stays where it is. **No** does not. After yes, the guest picks food and/or a plan, then a day and a time, and can copy the summary.

## Change the words

The invitation text is in [`index.html`](index.html): the question, the line under it, the step titles, and the button labels.

The food, the plans, the hours, and the lines **No** says while it runs are at the top of [`script.js`](script.js).

To greet someone by name, add it to the link: `https://nicogutierrezgarrido.github.io/salimos/?nombre=Camila`. Without `nombre`, the page stays as it is.

## Publish on GitHub Pages

1. Push this folder to a GitHub repository.
2. Open the repository **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`, then save.

The site will be at `https://<user>.github.io/<repo>/`. Paths are relative, so that address works without a build step.
