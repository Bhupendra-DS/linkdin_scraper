import asyncio
from playwright.async_api import async_playwright

async def inspect_linkedin_profile():
    """
    Open ONE LinkedIn profile and show exactly how the data is structured.
    This helps us understand what selectors to use.
    """
    
    # CHANGE THIS to one of your test profiles
    TEST_PROFILE_URL = "https://www.linkedin.com/in/saravananramesh19/"
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context()
        page = await context.new_page()
        
        # Login
        print("\n" + "="*60)
        print("STEP 1: LOGIN TO LINKEDIN (60 seconds)")
        print("="*60)
        await page.goto("https://www.linkedin.com/login")
        await page.wait_for_timeout(60000)
        
        # Navigate to profile
        print("\n" + "="*60)
        print(f"STEP 2: LOADING PROFILE...")
        print("="*60)
        await page.goto(TEST_PROFILE_URL)
        await page.wait_for_timeout(3000)
        
        # Scroll to load everything
        print("\nScrolling to load all content...")
        for i in range(10):
            await page.mouse.wheel(0, 1200)
            await page.wait_for_timeout(1000)
        
        print("\n" + "="*60)
        print("STEP 3: FINDING ALL SECTIONS ON PAGE")
        print("="*60)
        
        # Find ALL sections with headings
        all_sections = await page.query_selector_all('section')
        print(f"\nFound {len(all_sections)} sections total")
        
        print("\nSection headings found:")
        experience_section = None
        
        for idx, section in enumerate(all_sections, 1):
            try:
                # Look for h2 heading in this section
                heading = await section.query_selector('h2')
                if heading:
                    heading_text = await heading.inner_text()
                    heading_text = heading_text.strip()
                    print(f"  [{idx}] {heading_text}")
                    
                    # Check if this is the Experience section
                    if 'experience' in heading_text.lower() and 'featured' not in heading_text.lower():
                        experience_section = section
                        print(f"      ★ THIS IS THE EXPERIENCE SECTION!")
            except:
                pass
        
        if not experience_section:
            print("\n❌ Experience section not found!")
            print("Trying to find by ID...")
            
            # Try other selectors
            alt_selectors = [
                'div[id*="experience"]',
                'section[data-section="experience"]',
            ]
            
            for sel in alt_selectors:
                experience_section = await page.query_selector(sel)
                if experience_section:
                    print(f"✓ Found with: {sel}")
                    break
        else:
            print("\n✓ Experience section identified!")
        
        if not experience_section:
            print("❌ Could not find experience section at all")
            await browser.close()
            return
        
        # Get the section's HTML structure
        print("\n" + "="*60)
        print("EXPERIENCE SECTION HTML STRUCTURE (First 3000 chars)")
        print("="*60)
        
        html = await experience_section.inner_html()
        print(html[:3000])
        
        # Get all list items in experience section
        print("\n" + "="*60)
        print("EXPERIENCE LIST ITEMS")
        print("="*60)
        
        list_items = await experience_section.query_selector_all('ul > li')
        print(f"\nFound {len(list_items)} list items (li elements)")
        
        if len(list_items) == 0:
            print("Trying alternative: div elements...")
            list_items = await experience_section.query_selector_all('div[class*="entity"]')
            print(f"Found {len(list_items)} div elements")
        
        # Inspect first 3 experience blocks
        for idx, item in enumerate(list_items[:3], 1):
            print(f"\n{'='*60}")
            print(f"EXPERIENCE BLOCK #{idx}")
            print(f"{'='*60}")
            
            # Get text content
            text = await item.inner_text()
            lines = [l.strip() for l in text.split('\n') if l.strip()]
            
            print(f"\nText Lines ({len(lines)} total):")
            for i, line in enumerate(lines[:15], 1):  # First 15 lines
                print(f"  [{i:2d}] {line[:80]}")
            
            # Try to find specific elements
            print("\n--- Trying to find elements with common selectors ---")
            
            # Title selectors
            title_selectors = [
                'span[aria-hidden="true"]',
                '.t-bold span',
                'div[class*="entity-result__title"]',
                'a span[aria-hidden="true"]'
            ]
            
            print("\nLooking for TITLE:")
            for sel in title_selectors:
                elements = await item.query_selector_all(sel)
                if elements:
                    for elem in elements[:2]:
                        elem_text = await elem.inner_text()
                        print(f"  ✓ '{sel}' → '{elem_text[:60]}'")
            
            # Company selectors
            print("\nLooking for COMPANY:")
            company_selectors = [
                'span.t-14',
                '.t-normal span',
                'div[class*="entity-result__primary-subtitle"]'
            ]
            
            for sel in company_selectors:
                elements = await item.query_selector_all(sel)
                if elements:
                    for elem in elements[:2]:
                        elem_text = await elem.inner_text()
                        if elem_text.strip():
                            print(f"  ✓ '{sel}' → '{elem_text[:60]}'")
            
            # Duration selectors
            print("\nLooking for DURATION:")
            duration_selectors = [
                'span.t-black--light',
                '.t-14.t-black--light',
                'span[class*="date-range"]'
            ]
            
            for sel in duration_selectors:
                elements = await item.query_selector_all(sel)
                if elements:
                    for elem in elements[:2]:
                        elem_text = await elem.inner_text()
                        if elem_text.strip():
                            print(f"  ✓ '{sel}' → '{elem_text[:60]}'")
            
            print("\n--- Raw HTML of this block (first 800 chars) ---")
            block_html = await item.inner_html()
            print(block_html[:800])
        
        print("\n" + "="*60)
        print("INSPECTION COMPLETE")
        print("="*60)
        print("\nKeep the browser open to manually inspect if needed.")
        print("Press Ctrl+C to close when done.")
        
        # Keep browser open
        await page.wait_for_timeout(300000)  # 5 minutes
        
        await browser.close()

if __name__ == "__main__":
    asyncio.run(inspect_linkedin_profile())