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
    """
    if not job_start_date or not batch_end_date:
        return 'Unknown'
    
    if job_start_date < batch_end_date:
        return 'Pre-iMarticus'
    else:
        return 'Post-iMarticus'

# -----------------------------------------------------------
async def extract_linkedin_from_drive_pdf(page, drive_url):
    """Extract LinkedIn URL from a Google Drive PDF using browser"""
    try:
        print(f"  📄 Opening PDF in Drive...")
        
        await page.goto(drive_url, wait_until="domcontentloaded", timeout=30000)
        await asyncio.sleep(3)
        
        linkedin_pattern = r'linkedin\.com/in/[\w-]+'
        
        # Get all links on the page
        links = await page.query_selector_all('a[href*="linkedin.com/in/"]')
        
        if links:
            for link in links:
                href = await link.get_attribute('href')
                if href and 'linkedin.com/in/' in href:
                    print(f"  ✓ Found LinkedIn link: {href}")
                    return href
        
        # Method 2: Search for LinkedIn text
        page_text = await page.inner_text('body')
        matches = re.findall(linkedin_pattern, page_text, re.IGNORECASE)
        
        if matches:
            url = matches[0]
            if not url.startswith('http'):
                url = 'https://' + url
            print(f"  ✓ Found LinkedIn: {url}")
            return url
        
        # Method 3: Try to download and parse PDF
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
        
        print(f"  ✗ No LinkedIn URL found")
        return None
        
    except Exception as e:
        print(f"  ✗ Error extracting from PDF: {e}")
        return None

# -----------------------------------------------------------
def read_excel_profiles(path):
    """Read profiles from Excel with batch date information."""
    df = pd.read_excel(path, engine="openpyxl")
    
    print(f"\n[DEBUG] Excel columns found:")
    for i, col in enumerate(df.columns):
        print(f"  [{i}] {col}")
    
    batch_start_col = None
    batch_end_col = None
    
    for col in df.columns:
        col_lower = str(col).lower().strip()
        if 'batch' in col_lower and 'start' in col_lower:
            batch_start_col = col
            print(f"\n✓ Using '{col}' as Batch Start Date column")
        elif 'batch' in col_lower and 'end' in col_lower:
            batch_end_col = col
            print(f"✓ Using '{col}' as Batch End Date column")
    
    if not batch_end_col:
        print(f"\n⚠️  WARNING: No 'Batch End Date' column found!")
    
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
        
        # Parse batch dates
        if batch_start_col and pd.notna(row[batch_start_col]):
            try:
                batch_start = row[batch_start_col]
                if isinstance(batch_start, str):
                    batch_start = batch_start.strip()
                    for fmt in ['%d-%b-%y', '%d-%B-%y', '%m/%d/%Y', '%d/%m/%Y', '%Y-%m-%d', '%d-%m-%Y', '%m-%d-%Y']:
                        try:
                            profile_data['batch_start'] = datetime.strptime(batch_start, fmt)
                            break
                        except:
                            continue
                    if not profile_data['batch_start']:
                        profile_data['batch_start'] = pd.to_datetime(batch_start)
                else:
                    profile_data['batch_start'] = pd.to_datetime(batch_start)
            except:
                pass
        
        if batch_end_col and pd.notna(row[batch_end_col]):
            try:
                batch_end = row[batch_end_col]
                if isinstance(batch_end, str):
                    batch_end = batch_end.strip()
                    for fmt in ['%d-%b-%y', '%d-%B-%y', '%m/%d/%Y', '%d/%m/%Y', '%Y-%m-%d', '%d-%m-%Y', '%m-%d-%Y', '%d-%B-%Y']:
                        try:
                            profile_data['batch_end'] = datetime.strptime(batch_end, fmt)
                            break
                        except:
                            continue
                    if not profile_data['batch_end']:
                        profile_data['batch_end'] = pd.to_datetime(batch_end)
                else:
                    profile_data['batch_end'] = pd.to_datetime(batch_end)
            except:
                pass
        
        # Check for LinkedIn URL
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
        
        # Check for Drive link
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
def parse_experiences_from_text(section_text):
    """
    IMPROVED v4: Properly parse multi-role profiles.
    
    LinkedIn Multi-Role Structure:
    ==============================
    [Company Name]
    [Full-time · 1 yr 11 mos]  ← Company-level info
    [Location]
    
    [Role Title 1]  ← First/latest role
    [Apr 2025 - Present · 10 mos]
    [Skills/Description...]
    
    [Role Title 2]  ← Second role
    [Mar 2024 - Mar 2025 · 1 yr 1 mo]
    """
    
    lines = [l.strip() for l in section_text.split('\n') if l.strip()]
    
    skip_patterns = [
        r'^experience$', r'^about$', r'show all', r'see more', r'see less',
        r'… more', r'skills:', r'top skills', r'\+ \d+ skill', r'helped me get',
    ]
    
    employment_types = {
        'full-time', 'part-time', 'contract', 'freelance', 'internship', 
        'self-employed', 'seasonal', 'apprenticeship'
    }
    
    location_keywords = {
        'india', 'bangalore', 'bengaluru', 'mumbai', 'delhi', 'pune', 
        'hyderabad', 'chennai', 'kolkata', 'noida', 'gurgaon', 'gurugram',
        'on-site', 'remote', 'hybrid', 'karnataka', 'maharashtra', 'tamil nadu',
        'united states', 'uk', 'singapore', 'dubai', 'canada', 'maharastra'
    }
    
    def is_skip_line(line):
        return any(re.search(pattern, line.lower()) for pattern in skip_patterns)
    
    def is_employment_type_only(line):
        return line.lower().strip() in employment_types
    
    def is_location(line):
        line_lower = line.lower()
        has_location = any(keyword in line_lower for keyword in location_keywords)
        if ',' in line and len(line) < 60:
            return True
        return has_location
    
    def is_duration_line(line):
        """Check if line contains date range (MUST have year)"""
        if not re.search(r'\b\d{4}\b', line):
            return False
        # Must have month OR 'present'
        has_date = bool(re.search(r'\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|present)\b', line, re.IGNORECASE))
        return has_date
    
    def is_total_duration(line):
        """Check if line is 'X yrs Y mos' (total duration, not a date range)"""
        # Pattern: "3 yrs 2 mos" or "1 yr 5 mos" (NO specific dates)
        pattern = r'^\d+\s*(yr|year)s?\s*\d*\s*(mo|month)?s?$'
        return bool(re.match(pattern, line.strip(), re.IGNORECASE))
    
    def is_company_level_info(line):
        """Check if line is company-level info: 'Full-time · 1 yr 11 mos' or 'Full-time · 1 yr 11 mos · Location'"""
        if '·' not in line:
            return False
        parts = [p.strip().lower() for p in line.split('·')]
        # First part is employment type AND second part is total duration
        return (len(parts) >= 2 and 
                parts[0] in employment_types and 
                bool(re.search(r'\d+\s*(yr|year|mo|month)', parts[1])))
    
    def is_description(line):
        if len(line) > 150:
            return True
        if line and line[0] in ['•', '-']:
            return True
        if line.count('.') >= 2:
            return True
        return False
    
    def line_has_separator_with_employment(line):
        """Check if line is '[Company] · [Employment Type]'"""
        if '·' not in line:
            return False
        parts = [p.strip().lower() for p in line.split('·')]
        # Second part should be employment type
        return len(parts) >= 2 and parts[1] in employment_types
    
    experiences = []
    i = 0
    current_multi_role_company = None
    
    # Debug: Show what we're parsing
    print(f"\n[PARSE DEBUG] Section has {len(lines)} lines")
    
    while i < len(lines):
        line = lines[i]
        
        # Skip junk
        if (is_skip_line(line) or is_description(line)):
            i += 1
            continue
        
        # Check if this is a COMPANY header for multi-role
        # Pattern: Company name (no year, no ·) followed by company-level info
        if (5 <= len(line) <= 100 and not re.search(r'\b\d{4}\b', line) and '·' not in line and
            i + 1 < len(lines) and is_company_level_info(lines[i + 1])):
            
            # This is a multi-role company header
            current_multi_role_company = line
            print(f"  🏢 Multi-role company detected: {current_multi_role_company}")
            i += 2  # Skip company name and company-level info
            
            # Skip location line if present
            if i < len(lines) and is_location(lines[i]):
                i += 1
            
            continue
        
        # Check if this is a ROLE under multi-role company
        if current_multi_role_company and \
           5 <= len(line) <= 150 and not re.search(r'\b\d{4}\b', line) and '·' not in line and \
           not is_employment_type_only(line) and not is_location(line) and not is_total_duration(line):
            
            potential_title = line
            duration = None
            
            # Look for duration in next few lines
            for j in range(i+1, min(i+5, len(lines))):
                if is_duration_line(lines[j]):
                    duration = lines[j]
                    break
                if is_skip_line(lines[j]) or is_description(lines[j]):
                    continue
                # If we hit another potential role title, stop
                if (5 <= len(lines[j]) <= 150 and not re.search(r'\b\d{4}\b', lines[j]) and 
                    '·' not in lines[j] and not is_employment_type_only(lines[j]) and 
                    not is_location(lines[j])):
                    break
            
            if duration:
                start, end, present = parse_date_from_duration(duration)
                
                experiences.append({
                    "Title": potential_title,
                    "Company": current_multi_role_company,
                    "Duration": duration,
                    "start": start,
                    "end": end,
                    "present": present
                })
                print(f"  ✓ Parsed multi-role: {potential_title} @ {current_multi_role_company}")
                i += 1
                continue
        
        # Reset multi-role company if we see a new single-role entry
        if line_has_separator_with_employment(line) or \
           (i + 1 < len(lines) and line_has_separator_with_employment(lines[i + 1])):
            current_multi_role_company = None
        
        # SINGLE ROLE parsing (original logic)
        if 5 <= len(line) <= 100 and not re.search(r'\b\d{4}\b', line) and '·' not in line and \
           not is_employment_type_only(line) and not is_location(line) and not is_total_duration(line):
            
            potential_title = line
            company = None
            duration = None
            
            # Look ahead for company and duration
            for j in range(i+1, min(i+8, len(lines))):
                next_line = lines[j]
                
                # Skip junk
                if (is_skip_line(next_line) or is_description(next_line) or 
                    is_employment_type_only(next_line) or is_location(next_line) or 
                    is_total_duration(next_line) or is_company_level_info(next_line)):
                    continue
                
                # COMPANY line: Must have '·' with employment type
                if not company and line_has_separator_with_employment(next_line):
                    company = next_line.split('·')[0].strip()
                    if ',' in company:
                        company = company.split(',')[0].strip()
                
                # DURATION line: Has dates
                if not duration and is_duration_line(next_line):
                    duration = next_line
                
                if company and duration:
                    break
            
            # Validate and add
            if company and duration:
                # CRITICAL: company must != title
                if company.lower() != potential_title.lower():
                    # Extra validation: Company should not look like a job title
                    title_words = potential_title.lower().split()
                    company_words = company.lower().split()
                    
                    # If they share most words, it's likely wrong
                    common_words = set(title_words) & set(company_words)
                    if len(common_words) / max(len(title_words), 1) < 0.7:  # <70% overlap
                        
                        start, end, present = parse_date_from_duration(duration)
                        
                        experiences.append({
                            "Title": potential_title,
                            "Company": company,
                            "Duration": duration,
                            "start": start,
                            "end": end,
                            "present": present
                        })
                        print(f"  ✓ Parsed single-role: {potential_title} @ {company}")
                        i = j + 1
                        continue
                    else:
                        print(f"  ⚠️  Skipped (too similar): '{potential_title}' vs '{company}'")
                else:
                    print(f"  ⚠️  Skipped (title==company): '{potential_title}'")
        
        i += 1
    
    return experiences

# -----------------------------------------------------------
async def scrape_single_profile(page, url, batch_end_date=None):
    """Scrape profile and classify placement status."""
    print(f"\n▶ Processing {url}")
    await page.goto(url, wait_until="domcontentloaded", timeout=30000)

    # Deep scroll
    await page.evaluate("""
        async () => {
            for (let i = 0; i < 8; i++) {
                window.scrollBy(0, document.body.scrollHeight);
                await new Promise(r => setTimeout(r, 1500));
            }
        }
    """)

    # Find Experience section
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

    section_text = await section.inner_text()
    experiences = parse_experiences_from_text(section_text)

    if not experiences:
        print("✗ No valid experiences parsed")
        return pd.DataFrame()

    # Get latest experience
    latest = sorted(experiences, key=lambda x: x["start"] or datetime.min, reverse=True)[0]

    # Classify
    placement_status = classify_placement_status(latest["start"], batch_end_date)
    
    # Debug output
    print(f"\n  {'='*50}")
    if batch_end_date and latest["start"]:
        print(f"  📅 Job Start Date    : {latest['start'].strftime('%b %Y')} ({latest['start'].strftime('%Y-%m-%d')})")
        print(f"  📅 Batch End Date    : {batch_end_date.strftime('%b %Y')} ({batch_end_date.strftime('%Y-%m-%d')})")
        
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
async def run(excel, progress_callback=None):
    """Main scraping function with WebSocket progress updates."""
    profiles = read_excel_profiles(excel)
    total_profiles = len(profiles)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context()

        login = await context.new_page()
        await login.goto("https://www.linkedin.com/login")
        print("⏳ Login to LinkedIn (60 sec)")
        
        if progress_callback:
            await progress_callback({
                "status": "login",
                "message": "Please log in to LinkedIn in the browser window",
                "current": 0,
                "total": total_profiles
            })
        
        await login.wait_for_timeout(60000)
        await login.close()

        results = []
        current = 0

        for pinfo in profiles:
            current += 1
            student_name = pinfo.get('student_name', 'Unknown')
            
            if progress_callback:
                await progress_callback({
                    "status": "processing",
                    "message": f"Processing {student_name}",
                    "current": current,
                    "total": total_profiles,
                    "profile": {"name": student_name, "row": pinfo["row"]}
                })
            
            # Handle Drive links
            if pinfo["source"] == "drive":
                print(f"\n📂 Processing Drive resume: {pinfo['url']}")
                
                pdf_page = await context.new_page()
                try:
                    linkedin_url = await extract_linkedin_from_drive_pdf(pdf_page, pinfo["url"])
                finally:
                    await pdf_page.close()
                
                if not linkedin_url:
                    print("  ⏭️  Skipping - no LinkedIn URL found")
                    if progress_callback:
                        await progress_callback({
                            "status": "skipped",
                            "message": f"Skipped {student_name} - No LinkedIn URL found",
                            "current": current,
                            "total": total_profiles,
                            "profile": {"name": student_name, "row": pinfo["row"], "reason": "No LinkedIn URL"}
                        })
                    continue
                pinfo["url"] = linkedin_url
            
            # Scrape profile
            page = await context.new_page()
            try:
                df = await scrape_single_profile(page, pinfo["url"], batch_end_date=pinfo.get("batch_end"))
                
                if not df.empty:
                    df["Student_Name"] = student_name
                    df["Row_Number"] = pinfo["row"]
                    df["Batch_Start_Date"] = pinfo.get("batch_start")
                    df["Batch_End_Date"] = pinfo.get("batch_end")
                    results.append(df)
                    
                    # Send success with profile data
                    if progress_callback:
                        row_dict = df.iloc[0].to_dict()
                        # Convert datetime to string
                        for key, value in row_dict.items():
                            if isinstance(value, datetime):
                                row_dict[key] = value.strftime('%Y-%m-%d')
                            elif pd.isna(value):
                                row_dict[key] = None
                        
                        await progress_callback({
                            "status": "completed",
                            "message": f"Completed {student_name}",
                            "current": current,
                            "total": total_profiles,
                            "profile": row_dict
                        })
                else:
                    if progress_callback:
                        await progress_callback({
                            "status": "skipped",
                            "message": f"Skipped {student_name} - No experience data",
                            "current": current,
                            "total": total_profiles,
                            "profile": {"name": student_name, "row": pinfo["row"], "reason": "No experience"}
                        })
                    
                await asyncio.sleep(2)
            except Exception as e:
                error_msg = str(e)
                print(f"✗ Error on {pinfo['url']}: {error_msg}")
                import traceback
                traceback.print_exc()
                
                if progress_callback:
                    await progress_callback({
                        "status": "error",
                        "message": f"Error: {student_name} - {error_msg}",
                        "current": current,
                        "total": total_profiles,
                        "profile": {"name": student_name, "row": pinfo["row"], "error": error_msg}
                    })
            finally:
                await page.close()

        await browser.close()

        final_df = pd.concat(results, ignore_index=True) if results else pd.DataFrame()
        
        # Post-processing
        if not final_df.empty:
            print(f"\n{'='*60}")
            print("🔄 POST-PROCESSING: Re-classifying unknown statuses...")
            
            reclassified_count = 0
            for idx, row in final_df.iterrows():
                if row['Status'] == 'Unknown':
                    if pd.notna(row.get('Start_Date')) and pd.notna(row.get('Batch_End_Date')):
                        job_start = pd.to_datetime(row['Start_Date'])
                        batch_end = pd.to_datetime(row['Batch_End_Date'])
                        new_status = classify_placement_status(job_start, batch_end)
                        final_df.at[idx, 'Status'] = new_status
                        reclassified_count += 1
            
            if reclassified_count > 0:
                print(f"  ✓ Re-classified {reclassified_count} profiles")
            
            # Reorder columns
            column_order = [
                'Row_Number', 'Student_Name', 'Title', 'Company', 'Duration',
                'Start_Date', 'End_Date', 'Is_Present', 'Status',
                'Batch_Start_Date', 'Batch_End_Date', 'Profile_URL'
            ]
            
            existing_cols = [col for col in column_order if col in final_df.columns]
            final_df = final_df[existing_cols]
            
            # Save CSV
            import os
            output_filename = os.path.basename(excel).replace('.xlsx', '_results.csv').replace('.xls', '_results.csv')
            output_path = os.path.join(os.path.dirname(excel), output_filename)
            final_df.to_csv(output_path, index=False)
            
            # Send completion
            if progress_callback:
                status_counts = final_df['Status'].value_counts().to_dict() if 'Status' in final_df.columns else {}
                
                await progress_callback({
                    "status": "complete",
                    "message": f"Completed! Processed {len(final_df)} profiles",
                    "current": total_profiles,
                    "total": total_profiles,
                    "summary": {
                        "total_profiles": len(final_df),
                        "pre_imarticus": int(status_counts.get('Pre-iMarticus', 0)),
                        "post_imarticus": int(status_counts.get('Post-iMarticus', 0)),
                        "unknown": int(status_counts.get('Unknown', 0)),
                        "output_file": output_filename
                    }
                })
        else:
            if progress_callback:
                await progress_callback({
                    "status": "complete",
                    "message": "Completed but no data extracted",
                    "current": total_profiles,
                    "total": total_profiles,
                    "summary": {"total_profiles": 0}
                })
        
        return final_df

# -----------------------------------------------------------
if __name__ == "__main__":
    df = asyncio.run(run("checking Files.xlsx"))

    if not df.empty:
        print(f"\n{'='*60}")
        print(f"✅ Saved {len(df)} profiles to CSV")
        
        if 'Status' in df.columns:
            print("\n📊 Placement Status Breakdown:")
            status_counts = df['Status'].value_counts()
            total = len(df)
            for status, count in status_counts.items():
                percentage = (count / total) * 100
                print(f"  • {status:20s}: {count:3d} ({percentage:.1f}%)")
        
        print(f"\n{'='*60}")
    else:
        print("\n❌ No data scraped")