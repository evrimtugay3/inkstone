"""Render a private copy of the 141-page SIN 123 scan. Run outside the app server.

Requires PyMuPDF and Pillow. The build and offline pack never read this output.
"""
from pathlib import Path
import argparse
import concurrent.futures
import io

import pymupdf
from PIL import Image


def render(source, output, number):
    with pymupdf.open(source) as doc:
        page = doc[number - 1]
        if len(page.get_images()) != 1:
            raise ValueError(f"Expected one scan on page {number}")
        for marked in [False, True] if page.first_annot else [False]:
            width = min(page.get_images()[0][2], 1920)
            pix = page.get_pixmap(matrix=pymupdf.Matrix(width / page.rect.width, width / page.rect.width),
                                  annots=marked, alpha=False)
            image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
            suffix = "-marked" if marked else ""
            dest = output / f"{number}{suffix}.webp"
            image.save(dest, "WEBP", quality=87, method=3)
            with Image.open(io.BytesIO(dest.read_bytes())) as check:
                check.load()
                assert check.size == image.size
        return number if page.first_annot else None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scan", type=Path)
    parser.add_argument("private_root", type=Path)
    args = parser.parse_args()
    output = args.private_root.resolve() / "sin123"
    repo = Path(__file__).resolve().parents[1]
    if output.is_relative_to(repo) and not output.is_relative_to(repo / "private"):
        parser.error("Keep textbook files outside the project or in private/")
    with pymupdf.open(args.scan) as doc:
        if len(doc) != 141 or not all(574 <= p.rect.width <= 578 and 773 <= p.rect.height <= 777 for p in doc):
            parser.error("Expected the SIN 123 scan with 141 portrait pages.")
        output.mkdir(parents=True, exist_ok=False)
        # Rebuild the native PDF without edit history, annotator names or links.
        # Original class markings are available separately in the study viewer.
        with pymupdf.open() as clean:
            clean.insert_pdf(doc, links=False, annots=False, widgets=False)
            toc = doc.get_toc()
            for item in toc:
                if item[1].startswith("Introduction"):
                    item[2] = 7
            clean.set_toc(toc)
            clean.save(output / "book.pdf", garbage=4, deflate=True)
    with concurrent.futures.ProcessPoolExecutor(max_workers=4) as pool:
        pages = [pool.submit(render, args.scan, output, n) for n in range(1, 142)]
        print("Marked pages", [page for task in pages if (page := task.result())])
    print("Ready", output)


if __name__ == "__main__":
    main()
