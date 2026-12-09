import time
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

ROOT_DIR = Path(__file__).resolve().parent.parent
SCREENSHOT_DIR = ROOT_DIR.parent

def main():
    demo_uri = (ROOT_DIR / 'demo/index.html').resolve().as_uri()
    print(f'[E2E] Opening {demo_uri}')

    opts = Options()
    opts.add_argument('--headless=new')
    opts.add_argument('--no-sandbox')
    opts.add_argument('--disable-dev-shm-usage')
    opts.add_argument('--allow-file-access-from-files')
    opts.add_argument('--window-size=390,844')
    opts.add_experimental_option('mobileEmulation', {
        'deviceMetrics': {'width': 390, 'height': 844, 'pixelRatio': 2.0},
        'userAgent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    })

    driver = webdriver.Chrome(options=opts)
    try:
        driver.get(demo_uri)
        wait = WebDriverWait(driver, 30)

        # 1. Load synthetic HWP via file input (tests real local file selection!)
        file_input = driver.find_element(By.CSS_SELECTOR, '[data-role="file-input"]')
        file_input.send_keys(str((ROOT_DIR / 'fixtures/synthetic-report.hwp').resolve()))

        # Wait for SVG page 0 to render
        wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, '.pthv-page-slot svg.pthv-page-svg')) > 0)
        page_label = driver.find_element(By.CSS_SELECTOR, '[data-role="page-label"]').text
        print(f'[PASS] HWP rendered in mobile viewport: pageLabel={page_label}')
        driver.save_screenshot(str(SCREENSHOT_DIR / 'e2e_mobile_hwp.png'))

        # 2. Test Zoom In & Fit-Width
        slot0 = driver.find_element(By.CSS_SELECTOR, '.pthv-page-slot[data-page-index="0"]')
        w_fit = slot0.size['width']
        driver.find_element(By.CSS_SELECTOR, '[data-action="zoom-in"]').click()
        time.sleep(0.3)
        w_zoomed = slot0.size['width']
        assert w_zoomed > w_fit, f'Expected zoomed width ({w_zoomed}) > fit width ({w_fit})'
        driver.find_element(By.CSS_SELECTOR, '[data-action="zoom-fit"]').click()
        time.sleep(0.3)
        w_reset = slot0.size['width']
        assert abs(w_reset - w_fit) <= 2, f'Expected fit width reset ({w_reset} vs {w_fit})'
        print(f'[PASS] Zoom controls: fit={w_fit}px -> zoomed={w_zoomed}px -> reset={w_reset}px')

        # 3. Test Search & Highlight Overlay
        driver.find_element(By.CSS_SELECTOR, '[data-action="toggle-search"]').click()
        search_input = driver.find_element(By.CSS_SELECTOR, '[data-role="search-input"]')
        search_input.send_keys('로컬처리')
        wait.until(lambda d: d.find_element(By.CSS_SELECTOR, '[data-role="search-count"]').text != '0/0')
        count_text = driver.find_element(By.CSS_SELECTOR, '[data-role="search-count"]').text
        rects = driver.find_elements(By.CSS_SELECTOR, '.pthv-highlight-layer rect')
        assert len(rects) > 0, 'Expected SVG highlight <rect> elements'
        print(f'[PASS] Search "로컬처리": count={count_text}, highlightRects={len(rects)}')
        driver.save_screenshot(str(SCREENSHOT_DIR / 'e2e_mobile_search.png'))

        # 4. Test Print-to-PDF container preparation
        print_count = driver.execute_script(
            'const root = window.__hwpViewer.preparePrintPages(); return root ? root.querySelectorAll(".pthv-print-page").length : 0;'
        )
        assert print_count >= 2, f'Expected >= 2 print pages, got {print_count}'
        driver.execute_script('document.getElementById("pthv-print-root")?.remove();')
        print(f'[PASS] Print-to-PDF DOM preparation: {print_count} A4 SVG pages')

        # 5. Load synthetic HWPX via file input
        file_input.send_keys(str((ROOT_DIR / 'fixtures/synthetic-report.hwpx').resolve()))
        wait.until(lambda d: d.find_element(By.CSS_SELECTOR, '[data-role="title"]').text == 'synthetic-report.hwpx')
        wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, '.pthv-page-slot svg.pthv-page-svg')) > 0)
        hwpx_label = driver.find_element(By.CSS_SELECTOR, '[data-role="page-label"]').text
        print(f'[PASS] HWPX rendered in mobile viewport: pageLabel={hwpx_label}')

        print('\nAll Mobile E2E tests passed!')
    finally:
        driver.quit()

if __name__ == '__main__':
    main()
