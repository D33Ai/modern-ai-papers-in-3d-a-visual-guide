"""Check public entry points and chapter navigation and guided scenes at phone and desktop widths."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

PROJECT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_width(browser, url, width):
    height = {320: 568, 390: 844, 1280: 850}[width]
    page = browser.new_page(viewport={'width': width, 'height': height}, reduced_motion='reduce')
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # Speed up elapsed time for the automatic training sequence while painting its frames.
    page.add_init_script("""
        const browserFrame = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = callback => browserFrame(timestamp => callback(timestamp * 30));
    """)
    page.goto(url)
    chapters = page.locator("#chapter-select")
    chapters.locator("option").first.wait_for(state="attached")
    groups = ["network resnet tokens", "attention transformer bert",
              "training scaling gpt3", "lora rlhf diffusion",
              "families data neuron backprop generation vision multimodal"]
    assert chapters.locator("option").count() == len(groups)
    visited = 0
    for index, ids in enumerate(groups):
        if chapters.is_visible():
            chapters.select_option(str(index))
        else:
            page.locator("#chapters button").nth(index).click()
        tabs = page.locator("#tabs [role=tab]:visible")
        actual = tabs.evaluate_all("(els) => els.map(e => e.id.replace(/^tab-/, ''))")
        assert actual == ids.split(), (width, actual)
        for lesson in ids.split():
            tab = page.locator("#tab-" + lesson)
            tab.click()
            assert tab.get_attribute("aria-selected") == "true"
            assert page.locator("#lesson-title").inner_text().strip()
            assert page.locator("#stage").is_visible()
            assert page.locator("#paper-link").get_attribute("href").startswith("https://")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, lesson)
            play = page.locator("#play")
            play.click()
            assert "pause" in (play.get_attribute("aria-label") or play.inner_text()).lower()
            play.click()
            if page.locator("#start-guide").is_visible():
                page.locator("#start-guide").click()
            captions = []
            while page.locator("#guide-next").is_visible():
                caption = page.locator("#guide-title").inner_text()
                assert caption and caption not in captions, (width, lesson, caption)
                captions.append(caption)
                page.locator("#guide-next").click()
            assert len(captions) >= 3, (width, lesson)
            visited += len(captions)
    def open_lesson(anchor, expected):
        page.goto(url + "#" + anchor)
        assert page.locator("#tab-" + expected).get_attribute("aria-selected") == "true"

    open_lesson("fewshot", "gpt3")
    open_lesson("diffusion", "diffusion")
    page.locator("#next-lesson").click()
    assert page.locator("#tab-families").get_attribute("aria-selected") == "true"
    page.locator("#next-lesson").click()
    assert page.locator("#tab-network").get_attribute("aria-selected") == "true"
    page.goto(url + "#training")
    assert page.locator("#tab-training").get_attribute("aria-selected") == "true"
    assert page.locator("#play").get_attribute("aria-label") == "Run training"
    page.locator("#play").click()
    page.wait_for_function("document.querySelector('#play').getAttribute('aria-label') === 'Replay'")
    page.locator("#play").click()
    assert page.locator("#play").get_attribute("aria-label") == "Pause"
    page.locator("#play").click()
    page.locator("#tab-training").focus()
    page.keyboard.press("ArrowRight")
    assert page.locator("#tab-scaling").get_attribute("aria-selected") == "true"
    assert not errors, errors
    page.close()
    print(f"{width}px · {len(groups)} chapters and {visited} guided captions", flush=True)


if __name__ == "__main__":
    handler = partial(QuietHandler, directory=str(PROJECT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_BINARY"))
            for width in (320, 390, 1280):
                check_width(browser, f"http://127.0.0.1:{server.server_port}/docs/", width)
            browser.close()
        finally:
            server.shutdown()
