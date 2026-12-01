"""
scripts/scrape_form.py
Usage: python3 scripts/scrape_form.py "<GOOGLE_FORM_URL>"
"""
import sys
import re
import json
import requests

def scrape_google_form(url, output_file="scraped_questions.json"):
    # Ensure it ends with /viewform
    if "/viewform" not in url:
        url = url.split("?")[0].rstrip("/") + "/viewform"

    print(f"\n🌐 Fetching Google Form from: {url}")
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }

    try:
        res = requests.get(url, headers=headers, timeout=10)
        res.raise_for_status()
    except Exception as e:
        print(f"❌ Failed to reach form: {e}")
        return []

    # Google Forms embeds the full form structure in FB_PUBLIC_LOAD_DATA_
    match = re.search(r'FB_PUBLIC_LOAD_DATA_\s*=\s*(.*?);\s*</script>', res.text, re.DOTALL)
    if not match:
        print("❌ Could not find form data in page HTML. Make sure the form is public and doesn't require Google Workspace sign-in.")
        return []

    try:
        raw_data = json.loads(match.group(1))
    except Exception as e:
        print(f"❌ Error parsing form JSON: {e}")
        return []

    form_title = raw_data[1][8] or "Untitled Form"
    form_desc = raw_data[1][0] or ""
    print(f"📋 Form Title: {form_title}")
    if form_desc:
        print(f"📝 Description: {form_desc[:120]}...\n")

    items = raw_data[1][1] or []
    extracted = []

    type_mapping = {
        0: "short_answer",
        1: "paragraph",
        2: "multiple_choice",
        3: "dropdown",
        4: "checkboxes",
        5: "linear_scale"
    }

    for item in items:
        if not item or len(item) < 4:
            continue

        q_id = item[0]
        q_title = item[1]
        q_desc = item[2] or ""
        q_type_code = item[3]
        q_type = type_mapping.get(q_type_code, "other")

        options = []
        if len(item) > 4 and item[4] and len(item[4]) > 0:
            entry = item[4][0]
            if len(entry) > 1 and entry[1]:
                # Extract options list
                options = [opt[0] for opt in entry[1] if opt and opt[0]]

        if q_title:
            extracted.append({
                "id": q_id,
                "question": q_title.strip(),
                "description": q_desc.strip(),
                "type": q_type,
                "options": options
            })

    print(f"✅ Extracted {len(extracted)} questions!\n")

    # Print a summary preview in console
    for i, q in enumerate(extracted, 1):
        opt_str = f" ({len(q['options'])} options)" if q['options'] else " [Open Text]"
        print(f"  {i}. [{q['type'].upper()}]{opt_str} {q['question']}")

    # Save to JSON
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(extracted, f, indent=2, ensure_ascii=False)

    print(f"\n💾 Saved structured questions to: {output_file}")
    return extracted

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/scrape_form.py <GOOGLE_FORM_URL>")
        sys.exit(1)

    form_url = sys.argv[1]
    scrape_google_form(form_url)
