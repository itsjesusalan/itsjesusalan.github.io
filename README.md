<img src="public/favicon.svg" width="88" alt="The letters j and a, with a small golden brain as the dot of the j">

# ja

The portfolio of **Jesus Alan Hernandez**, biomedical engineer and cognitive
science student in Rijeka, Croatia.

**[itsjesusalan.github.io](https://itsjesusalan.github.io)**

*ja* is for Jesus Alan. In Croatian, it also means "I".

## 7,000 points, five shapes

One cloud of points follows you through the page and rearranges itself to match
what you are reading:

| Shape | What it stands for |
| --- | --- |
| Brain | Where it all starts |
| Prototypes | Imagined speech from EEG: samples gather around their class |
| Molecule | ScOPE, which compares molecules by how well they compress |
| Organ | A medical scan split across four GPUs |
| Documents | A CV matched to a job description |

It is drawn on a plain 2D canvas, with no 3D library. The code is in
[`scene.ts`](src/scripts/scene.ts).

## Made for the keyboard

| Key | Action |
| --- | --- |
| `Ctrl K` or `⌘K` | Search everything |
| `J` / `K` | Next / previous section |
| `B` | Copy all papers as BibTeX |
| `C` | Copy my email |
| `D` | Download my CV |
| `T` | Switch between dark and light |
| `?` | Show the shortcuts |

## One file

All the content lives in [`portfolio.yaml`](portfolio.yaml). Edit it, push to
`main`, and the site updates itself.

```sh
npm install
npm run dev
```

Built with [Astro](https://astro.build). Set in Newsreader and IBM Plex.

## Say hello

If you also wonder how minds and machines think, write to me at
[alanhernandezgalvan@icloud.com](mailto:alanhernandezgalvan@icloud.com).
