"""Build the private SIN 107 readers from the two Standard Course PDFs.

Requires PyMuPDF and Pillow. No book files are bundled by the web build.
"""
import argparse
import concurrent.futures
from pathlib import Path

import pymupdf
from PIL import Image


STARTS = ([21, 27, 33, 41, 49, 59, 67, 75, 83, 91, 101, 109, 117, 123, 131], range(21, 134, 8))


def render(source, number, width):
    with pymupdf.open(source) as book:
        page = book[number - 1]
        scale = (2500 if page.rect.width > page.rect.height else width) / page.rect.width
        pix = page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False, annots=False)
        image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        path = source.parent / f"{number}.webp"
        image.save(path, "WEBP", quality=85, method=3)
        with Image.open(path) as check:
            check.load()
            if check.size != image.size:
                raise ValueError(f"Incomplete image at {path}")
        return path.stat().st_size


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", type=Path, nargs=2)
    parser.add_argument("private_root", type=Path)
    args = parser.parse_args()
    root = args.private_root.resolve()
    repo = Path(__file__).resolve().parents[1]
    if root.is_relative_to(repo) and not root.is_relative_to(repo / "private"):
        parser.error("Keep textbook files outside the project or in private/")
    for level, source in enumerate(args.sources, 1):
        count = 147 + 2 * level
        output = root / f"sin107-{level}"
        with pymupdf.open(source) as doc, pymupdf.open() as clean:
            if len(doc) != count or any(p.rect.width > p.rect.height for p in list(doc)[:148]):
                parser.error(f"Expected the {count}-page HSK {level} book")
            output.mkdir(parents=True, exist_ok=False)
            clean.insert_pdf(doc, links=False, annots=False, widgets=False)
            toc = [[1, "Contents", 15]]
            toc.extend([1, f"Lesson {i}", n] for i, n in enumerate(STARTS[level - 1], 1))
            toc.extend([[1, "Vocabulary", count - 10], [1, "Characters", count - 2], [1, "Radicals", count - 1]])
            if level == 1:
                toc.append([1, "Syllables", count])
            clean.set_toc(toc)
            clean.save(output / "book.pdf", garbage=4, deflate=True)
        with concurrent.futures.ProcessPoolExecutor(max_workers=4) as pool:
            tasks = [pool.submit(render, output / "book.pdf", n, 1700 if level == 1 else 1600)
                     for n in range(1, count + 1)]
            print("Ready", output, count, "pages", sum(job.result() for job in tasks), "bytes", flush=True)


if __name__ == "__main__":
    main()
