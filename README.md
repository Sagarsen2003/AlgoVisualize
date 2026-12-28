<p align="center">
  <a href="https://algovisualize-sagar.vercel.app/">
    <img src="./public/algovisualize.svg" width="96" height="96" alt="AlgoVisualize logo">
  </a>
</p>

<h1 align="center">AlgoVisualize</h1>

<p align="center">
  <a href="https://algovisualize-sagar.vercel.app/">Open AlgoVisualize</a> ·
  <a href="https://algovisualize-sagar.vercel.app/#library">Browse problems by topic</a>
</p>

A React and TypeScript visualizer for [Sagarsen2003’s Java solutions](https://github.com/Sagarsen2003/LeetCode-Solved--Problems/tree/b53b4835653ab6e607067bdd8be20e9417bc8a10). The library contains 19 problems grouped into nine topics. Each problem has three examples, editable input, a diagram, an explanation and highlighted Java.

## Open the app

Open **AlgoVisualize.html** after building for an offline copy. The LeetCode and GitHub links need internet access. AlgoVisualize always uses dark mode. Saved problems are stored in the current browser when available and may differ between the local file and a hosted copy.

## Develop and test

Use Node.js 24 or newer and npm. From this directory run

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5180
```

Open [the visualizer](http://127.0.0.1:5180/) or [the grouped library](http://127.0.0.1:5180/#library). Open a specific problem with a hash such as [#139](http://127.0.0.1:5180/#139).

- Press **/** to search and **←** or **→** to step. Press **Space** with the page focused to play or pause.
- Select **Edit input** to run a different example. Input sizes are bounded to keep the diagrams readable.
- Open **Approach** for the reasoning behind the solution. The code view hides comments and imports for readability. **Copy code** copies the original Java file.
- Run `npm test` for trace, validation and source coverage tests. With the dev server running and Chrome installed, run `npm run test:browser` for desktop and mobile viewport checks. Set `TEST_URL` to use another URL.
- Run `npm run build` to type-check, generate the static site in `dist/` and create the standalone `AlgoVisualize.html` file. Serve `dist/` at the site root. The app needs no backend.

## How the walkthroughs work

The Java snapshot is in `src/java/`. The browser uses TypeScript simulations of those methods in `src/trace.ts`. Each step contains a diagram state, variable values and matching source fragments. Some steps group related Java operations. The complexity notes describe the Java code and exclude the visualization history.

The solution for Sqrt(x) uses the repository’s Math.sqrt call. The walkthrough explains the difference from the exercise’s restriction on built-in square roots.

To add a problem, copy its Java file, add metadata and examples in `src/catalog.ts`, implement the trace in `src/trace.ts`, then add expected results in `tests/algorithms.test.mjs`. Changes to the upstream repository are not pulled automatically.

