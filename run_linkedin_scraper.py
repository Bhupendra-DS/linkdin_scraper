import asyncio
import pandas as pd
from playwright.async_api import async_playwright
from datetime import datetime
import re
import PyPDF2
import requests
from io import BytesIO

# -----------------------------------------------------------
def parse_date_from_duration(duration):
    if not duration:
        return None, None, False

    is_present = "present" in duration.lower()
    
    # Find all month-year patterns
    dates = re.findall(r'\b([A-Za-z]{3})\s+(\d{4})\b', duration)

    month_map = {
        'jan':1,'feb':2,'mar':3,'apr':4,'may':5,'jun':6,
        'jul':7,'aug':8,'sep':9,'oct':10,'nov':11,'dec':12
    }

    start = end = None
    valid_dates = []
    
    # Filter to only valid months
    for m, y in dates:
        if m.lower() in month_map:
            valid_dates.append((m, y))
    
    if valid_dates:
        m, y = valid_dates[0]
        start = datetime(int(y), month_map[m.lower()], 1)

        if not is_present and len(valid_dates) > 1:
            m, y = valid_dates[1]
            end = datetime(int(y), month_map[m.lower()], 1)

    return start, end, is_present

# -----------------------------------------------------------
def classify_placement_status(job_start_date, batch_end_date):
    """
    Classify if job was obtained before or after batch completion.
    
    Args:
        job_start_date: datetime object of when job started
        batch_end_date: datetime object of when batch ended
    
    Returns:
        str: 'Pre-iMarticus', 'Post-iMarticus', or 'Unknown'
    """
    if not job_start_date or not batch_end_date:
        return 'Unknown'
    
    # If job started before batch ended
    if job_start_date < batch_end_date:
        return 'Pre-iMarticus'
    # If job started on or after batch ended
    else:
        return 'Post-iMarticus'

# -----------------------------------------------------------
async def extract_linkedin_from_drive_pdf(page, drive_url):
    """Extract LinkedIn URL from a Google Drive PDF using browser"""
    try:
        print(f"  📄 Opening PDF in Drive...")
        
        # Navigate to the Drive URL
        await page.goto(drive_url, wait_until="domcontentloaded", timeout=30000)
        await asyncio.sleep(3)
        
        # Try to find LinkedIn link in the PDF viewer
        # Method 1: Look for visible text links
        linkedin_pattern = r'linkedin\.com/in/[\w-]+'
        
        # Get all links on the page
        links = await page.query_selector_all('a[href*="linkedin.com/in/"]')
        
        if links:
            for link in links:
                href = await link.get_attribute('href')
                if href and 'linkedin.com/in/' in href:
                    print(f"  ✓ Found LinkedIn link: {href}")
                    return href
        
        # Method 2: Search for LinkedIn text and extract pattern
        page_text = await page.inner_text('body')
        matches = re.findall(linkedin_pattern, page_text, re.IGNORECASE)
        
        if matches:
            url = matches[0]
            if not url.startswith('http'):
                url = 'https://' + url
            print(f"  ✓ Found LinkedIn: {url}")
            return url
        
        # Method 3: Try to download and parse PDF with PyPDF2
        print(f"  📥 Attempting PDF download...")
        file_id = None
        if '/file/d/' in drive_url:
            file_id = drive_url.split('/file/d/')[1].split('/')[0]
        elif 'id=' in drive_url:
            file_id = drive_url.split('id=')[1].split('&')[0]
        elif 'open?id=' in drive_url:
            file_id = drive_url.split('open?id=')[1].split('&')[0]
        
        if file_id:
            download_url = f'https://drive.google.com/uc?export=download&id={file_id}'
            response = requests.get(download_url, timeout=30)
            
            if response.status_code == 200:
                pdf_file = BytesIO(response.content)
                pdf_reader = PyPDF2.PdfReader(pdf_file)
                
                for pdf_page in pdf_reader.pages:
                    text = pdf_page.extract_text()
                    matches = re.findall(linkedin_pattern, text, re.IGNORECASE)
                    
                    if matches:
                        url = matches[0]
                        if not url.startswith('http'):
                            url = 'https://' + url
                        print(f"  ✓ Found LinkedIn in PDF: {url}")
                        return url
                    
                    # Also try to get annotations/links
                    if '/Annots' in pdf_page:
                        annots = pdf_page['/Annots']
                        for annot in annots:
                            obj = annot.get_object()
                            if '/A' in obj and '/URI' in obj['/A']:
                                uri = obj['/A']['/URI']
                                if 'linkedin.com/in/' in uri:
                                    print(f"  ✓ Found LinkedIn link: {uri}")
                                    return uri
        
        print(f"  ✗ No LinkedIn URL found")
        return None
        
    except Exception as e:
        print(f"  ✗ Error extracting from PDF: {e}")
        return None

# -----------------------------------------------------------
def read_excel_profiles(path):
    """
    Read profiles from Excel with batch date information.
    Auto-detects column names for batch dates.
    """
    df = pd.read_excel(path, engine="openpyxl")
    
    # Print available columns for debugging
    print(f"\n[DEBUG] Excel columns found:")
    for i, col in enumerate(df.columns):
        print(f"  [{i}] {col}")
    
    # Auto-detect batch date columns (flexible matching)
    batch_start_col = None
    batch_end_col = None
    
    for col in df.columns:
        col_lower = str(col).lower().strip()
        # Match variations: "Batch Start Date", "batch_start_date", "BatchStartDate", etc.
        if 'batch' in col_lower and 'start' in col_lower:
            batch_start_col = col
            print(f"\n✓ Using '{col}' as Batch Start Date column")
        elif 'batch' in col_lower and 'end' in col_lower:
            batch_end_col = col
            print(f"✓ Using '{col}' as Batch End Date column")
    
    if not batch_end_col:
        print(f"\n⚠️  WARNING: No 'Batch End Date' column found!")
        print(f"   Please ensure your Excel has a column containing 'batch' and 'end' in the name")
    
    profiles = []

    for i, row in df.iterrows():
        profile_data = {
            "row": i+2,
            "source": None,
            "url": None,
            "student_name": row.get("Student Name", row.get("Student_Name", f"Student_{i+2}")),
            "batch_start": None,
            "batch_end": None
        }
        
        # Parse batch start date
        if batch_start_col and pd.notna(row[batch_start_col]):
            try:
                batch_start = row[batch_start_col]
                
                # Debug: show raw value
                print(f"\n[DEBUG] Row {i+2}: Raw Batch Start = {batch_start} (type: {type(batch_start).__name__})")
                
                if isinstance(batch_start, str):
                    batch_start = batch_start.strip()
                    # Try multiple date formats
                    for fmt in ['%d-%b-%y', '%d-%B-%y', '%m/%d/%Y', '%d/%m/%Y', '%Y-%m-%d', '%d-%m-%Y', '%m-%d-%Y']:
                        try:
                            profile_data['batch_start'] = datetime.strptime(batch_start, fmt)
                            print(f"  ✓ Parsed Batch Start: {profile_data['batch_start'].strftime('%Y-%m-%d')}")
                            break
                        except:
                            continue
                    
                    if not profile_data['batch_start']:
                        try:
                            profile_data['batch_start'] = pd.to_datetime(batch_start)
                            print(f"  ✓ Parsed Batch Start (pandas): {profile_data['batch_start'].strftime('%Y-%m-%d')}")
                        except:
                            print(f"  ✗ Failed to parse: {batch_start}")
                else:
                    profile_data['batch_start'] = pd.to_datetime(batch_start)
                    print(f"  ✓ Batch Start: {profile_data['batch_start'].strftime('%Y-%m-%d')}")
            except Exception as e:
                print(f"  ✗ Error parsing Batch Start: {e}")
        
        # Parse batch end date
        if batch_end_col and pd.notna(row[batch_end_col]):
            try:
                batch_end = row[batch_end_col]
                
                # Debug: show raw value
                print(f"[DEBUG] Row {i+2}: Raw Batch End = {batch_end} (type: {type(batch_end).__name__})")
                
                if isinstance(batch_end, str):
                    batch_end = batch_end.strip()
                    # Try multiple date formats, including "31-March-24"
                    for fmt in ['%d-%b-%y', '%d-%B-%y', '%m/%d/%Y', '%d/%m/%Y', '%Y-%m-%d', '%d-%m-%Y', '%m-%d-%Y', '%d-%B-%Y']:
                        try:
                            profile_data['batch_end'] = datetime.strptime(batch_end, fmt)
                            print(f"  ✓ Parsed Batch End: {profile_data['batch_end'].strftime('%Y-%m-%d')}")
                            break
                        except:
                            continue
                    
                    if not profile_data['batch_end']:
                        try:
                            profile_data['batch_end'] = pd.to_datetime(batch_end)
                            print(f"  ✓ Parsed Batch End (pandas): {profile_data['batch_end'].strftime('%Y-%m-%d')}")
                        except:
                            print(f"  ✗ Failed to parse: {batch_end}")
                else:
                    profile_data['batch_end'] = pd.to_datetime(batch_end)
                    print(f"  ✓ Batch End: {profile_data['batch_end'].strftime('%Y-%m-%d')}")
                
            except Exception as e:
                print(f"  ✗ Error parsing Batch End: {e}")
        
        # Check for direct LinkedIn URL
        url_col = None
        for col in ['profile_url', 'Profile_URL', 'LinkedIn URL', 'linkedin_url', 'URL']:
            if col in df.columns:
                url_col = col
                break
        
        if url_col and pd.notna(row[url_col]):
            url = str(row[url_col]).strip()
            if "linkedin.com/in/" in url.lower():
                profile_data["url"] = url
                profile_data["source"] = "direct"
                profiles.append(profile_data)
                continue
        
        # Check for Google Drive resume link
        drive_col = None
        for col in ['drive_link', 'Drive_Link', 'resume_link', 'Resume_Link', 'Google Drive']:
            if col in df.columns:
                drive_col = col
                break
        
        if drive_col and pd.notna(row[drive_col]):
            drive_url = str(row[drive_col]).strip()
            
            if 'drive.google.com' in drive_url.lower():
                profile_data["url"] = drive_url
                profile_data["source"] = "drive"
                profiles.append(profile_data)

    print(f"\n[INFO] Loaded {len(profiles)} profiles")
    profiles_with_batch = sum(1 for p in profiles if p['batch_end'] is not None)
    print(f"[INFO] {profiles_with_batch}/{len(profiles)} profiles have Batch End Date")
    
    return profiles

# -----------------------------------------------------------
async def scrape_single_profile(page, url, batch_end_date=None):
    """
    Scrape profile and classify placement status based on batch end date.
    """
    print(f"\n▶ Processing {url}")
    await page.goto(url, wait_until="domcontentloaded", timeout=30000)

    # Deep scroll to load lazy content
    await page.evaluate("""
        async () => {
            for (let i = 0; i < 8; i++) {
                window.scrollBy(0, document.body.scrollHeight);
                await new Promise(r => setTimeout(r, 1500));
            }
        }
    """)

    # Try multiple selectors for Experience section
    experience_selectors = [
        'section:has(h2:has-text("Experience"))',
        'div[id*="experience"]',
        'section:has(div:has-text("Experience"))',
        'section:has(span:has-text("Experience"))',
        '#experience-section'
    ]

    section = None
    for selector in experience_selectors:
        section = await page.query_selector(selector)
        if section:
            section_text = await section.inner_text()
            first_line = section_text.split('\n')[0].strip().lower()
            
            if 'experience' in first_line and 'about' not in first_line:
                print(f"✓ Found experience section")
                break
            else:
                section = None

    if not section:
        print("✗ Experience section not found")
        return pd.DataFrame()

    # Parse the entire section text
    section_text = await section.inner_text()
    lines = [l.strip() for l in section_text.split('\n') if l.strip()]
    
    # Skip junk patterns
    skip_patterns = [
        'experience', 'show all', '… more', 'top skills', 'about',
        'skills:', 'less', 'see more', 'see less'
    ]
    
    experiences = []
    i = 0
    while i < len(lines):
        line = lines[i]
        
        # Skip headers and junk
        if any(pattern in line.lower() for pattern in skip_patterns):
            i += 1
            continue
        
        # Skip descriptions
        if len(line) > 120 or (line and line[0].isdigit()) or line.startswith('•'):
            i += 1
            continue
            
        # Look for job title
        if len(line) > 5 and len(line) < 100 and not re.search(r'\d{4}', line):
            title = line
            company = None
            duration = None
            
            # Look ahead for company and duration
            for j in range(i+1, min(i+8, len(lines))):
                next_line = lines[j]
                
                if any(pattern in next_line.lower() for pattern in skip_patterns):
                    continue
                
                # Duration has year and time words
                if re.search(r'\d{4}', next_line) and any(x in next_line.lower() for x in ['yr', 'mo', 'present', 'mos']):
                    duration = next_line
                    
                # Company line
                elif not company and '·' in next_line:
                    company = next_line.split('·')[0].strip()
                    
                elif not company and not re.search(r'\d{4}', next_line) and 2 < len(next_line) < 80:
                    if next_line.lower() not in ['full-time', 'part-time', 'contract', 'freelance', 'internship']:
                        company = next_line
                        
                if company and duration:
                    break
            
            # Only add if we have valid data
            if title and company and duration:
                start, end, present = parse_date_from_duration(duration)
                
                if len(company) < 2 or company.lower() in skip_patterns:
                    i += 1
                    continue
                
                experiences.append({
                    "Title": title,
                    "Company": company,
                    "Duration": duration,
                    "start": start,
                    "end": end,
                    "present": present
                })
                print(f"  ✓ Parsed: {title} @ {company}")
                i += 6
                continue
        
        i += 1

    if not experiences:
        print("✗ No valid experiences parsed")
        return pd.DataFrame()

    # Get latest experience
    latest = sorted(
        experiences,
        key=lambda x: x["start"] or datetime.min,
        reverse=True
    )[0]

    # Classify placement status
    placement_status = classify_placement_status(latest["start"], batch_end_date)
    
    # Enhanced debug output with color coding
    print(f"\n  {'='*50}")
    if batch_end_date and latest["start"]:
        print(f"  📅 Job Start Date    : {latest['start'].strftime('%b %Y')} ({latest['start'].strftime('%Y-%m-%d')})")
        print(f"  📅 Batch End Date    : {batch_end_date.strftime('%b %Y')} ({batch_end_date.strftime('%Y-%m-%d')})")
        
        # Show comparison
        days_diff = (latest["start"] - batch_end_date).days
        months_diff = days_diff // 30
        
        if placement_status == 'Post-iMarticus':
            print(f"  ✅ Job started {abs(months_diff)} months AFTER batch ended")
            print(f"  📊 Status: Post-iMarticus ✓")
        elif placement_status == 'Pre-iMarticus':
            print(f"  ⚠️  Job started {abs(months_diff)} months BEFORE batch ended")
            print(f"  📊 Status: Pre-iMarticus")
    else:
        if not batch_end_date:
            print(f"  ⚠️  Batch End Date: MISSING from Excel")
        if not latest["start"]:
            print(f"  ⚠️  Job Start Date: Could not extract from LinkedIn")
        print(f"  📊 Status: Unknown (missing date data)")
    print(f"  {'='*50}\n")

    print(f"✓ Latest: {latest['Title']} at {latest['Company']} [{placement_status}]")

    return pd.DataFrame([{
        "Profile_URL": url,
        "Title": latest["Title"],
        "Company": latest["Company"],
        "Duration": latest["Duration"],
        "Start_Date": latest["start"],
        "End_Date": latest["end"],
        "Is_Present": latest["present"],
        "Status": placement_status
    }])

# -----------------------------------------------------------
async def run(excel):
    profiles = read_excel_profiles(excel)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context()

        login = await context.new_page()
        await login.goto("https://www.linkedin.com/login")
        print("⏳ Login to LinkedIn (60 sec)")
        await login.wait_for_timeout(60000)
        await login.close()

        results = []

        for pinfo in profiles:
            # If it's a Drive link, extract LinkedIn URL first
            if pinfo["source"] == "drive":
                print(f"\n📂 Processing Drive resume: {pinfo['url']}")
                
                pdf_page = await context.new_page()
                try:
                    linkedin_url = await extract_linkedin_from_drive_pdf(pdf_page, pinfo["url"])
                finally:
                    await pdf_page.close()
                
                if not linkedin_url:
                    print("  ⏭️  Skipping - no LinkedIn URL found")
                    continue
                pinfo["url"] = linkedin_url
            
            # Now scrape the LinkedIn profile with batch end date
            page = await context.new_page()
            try:
                df = await scrape_single_profile(
                    page, 
                    pinfo["url"],
                    batch_end_date=pinfo.get("batch_end")
                )
                
                if not df.empty:
                    # Add student name and row info
                    df["Student_Name"] = pinfo.get("student_name", "Unknown")
                    df["Row_Number"] = pinfo["row"]
                    df["Batch_Start_Date"] = pinfo.get("batch_start")
                    df["Batch_End_Date"] = pinfo.get("batch_end")
                    results.append(df)
                    
                await asyncio.sleep(2)  # Rate limiting
            except Exception as e:
                print(f"✗ Error on {pinfo['url']}: {str(e)}")
                import traceback
                traceback.print_exc()
            finally:
                await page.close()

        await browser.close()

        return pd.concat(results, ignore_index=True) if results else pd.DataFrame()

# -----------------------------------------------------------
if __name__ == "__main__":
    df = asyncio.run(run("checking Files.xlsx"))

    if not df.empty:
        # POST-PROCESSING: Re-classify any "Unknown" status if we have the dates
        print(f"\n{'='*60}")
        print("🔄 POST-PROCESSING: Re-classifying unknown statuses...")
        print(f"{'='*60}")
        
        unknown_count = 0
        reclassified_count = 0
        
        for idx, row in df.iterrows():
            if row['Status'] == 'Unknown':
                unknown_count += 1
                
                # Check if we have both dates available
                if pd.notna(row.get('Start_Date')) and pd.notna(row.get('Batch_End_Date')):
                    job_start = pd.to_datetime(row['Start_Date'])
                    batch_end = pd.to_datetime(row['Batch_End_Date'])
                    
                    # Re-classify
                    new_status = classify_placement_status(job_start, batch_end)
                    df.at[idx, 'Status'] = new_status
                    
                    print(f"  ✓ Row {row.get('Row_Number', idx+1)} ({row.get('Student_Name', 'Unknown')}): {new_status}")
                    print(f"    Job: {job_start.strftime('%b %Y')} | Batch End: {batch_end.strftime('%b %Y')}")
                    reclassified_count += 1
                else:
                    missing = []
                    if pd.isna(row.get('Start_Date')):
                        missing.append("Job Start Date")
                    if pd.isna(row.get('Batch_End_Date')):
                        missing.append("Batch End Date")
                    print(f"  ✗ Row {row.get('Row_Number', idx+1)}: Cannot classify - Missing: {', '.join(missing)}")
        
        if unknown_count > 0:
            print(f"\n  Summary: {reclassified_count}/{unknown_count} Unknown statuses re-classified")
        else:
            print(f"\n  ✓ All profiles already classified!")
        
        # Reorder columns for better readability
        column_order = [
            'Row_Number', 'Student_Name', 'Title', 'Company', 'Duration',
            'Start_Date', 'End_Date', 'Is_Present', 'Status',
            'Batch_Start_Date', 'Batch_End_Date', 'Profile_URL'
        ]
        
        # Only include columns that exist
        existing_cols = [col for col in column_order if col in df.columns]
        df = df[existing_cols]
        
        # Save to CSV
        df.to_csv("linkedin_experience_data.csv", index=False)
        
        # Print summary statistics
        print(f"\n{'='*60}")
        print(f"✅ Saved {len(df)} profiles to linkedin_experience_data.csv")
        print(f"{'='*60}")
        
        if 'Status' in df.columns:
            print("\n📊 Placement Status Breakdown:")
            status_counts = df['Status'].value_counts()
            total = len(df)
            for status, count in status_counts.items():
                percentage = (count / total) * 100
                print(f"  • {status:20s}: {count:3d} candidates ({percentage:.1f}%)")
        
        # Show status by current employment
        if 'Is_Present' in df.columns and 'Status' in df.columns:
            print("\n📊 Current Employment by Status:")
            currently_employed = df[df['Is_Present'] == True]
            if len(currently_employed) > 0:
                print(f"  Currently Employed: {len(currently_employed)}/{total} ({len(currently_employed)/total*100:.1f}%)")
                for status in currently_employed['Status'].unique():
                    count = len(currently_employed[currently_employed['Status'] == status])
                    print(f"    - {status}: {count}")
        
        print(f"\n{'='*60}")
    else:
        print("\n❌ No data scraped")