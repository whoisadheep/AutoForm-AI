"""
scripts/scrape_html_form.py
Universal HTML Form Scraper (Govt Portals, Standard Job Applications, ATS).
Requires zero external pip libraries — works out of the box with Python standard library.

Uses a lightweight DOM tree builder built on Python's native html.parser.
Supports:
  - Wrapping <label> tags (Vue, Nuxt, React, modern portals)
  - Explicit <label for="id"> tags
  - ARIA attributes (aria-label, aria-labelledby)
  - Table-based government portal forms (UPSC, SSC, State PSCs)
  - Dropdown options extraction
  - Radio / Checkbox grouping
  - Stripping auxiliary action buttons (Send OTP, Verify, etc.)

Usage:
  1. From a local HTML file (Best for login-protected or OTP-walled portals):
     python3 scripts/scrape_html_form.py --file "training html/Candidate Registration.html"

  2. From a live URL:
     python3 scripts/scrape_html_form.py "https://example-govt-portal.gov/apply"
"""
import sys
import os
import re
import json
import ssl
import urllib.request
from html.parser import HTMLParser

class DOMNode:
    VOID_TAGS = {
        'area', 'base', 'br', 'col', 'embed', 'hr', 'img',
        'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'
    }

    def __init__(self, tag, attrs=None, parent=None):
        self.tag = tag.lower() if tag else ''
        self.attrs = dict(attrs) if attrs else {}
        self.parent = parent
        self.children = []
        self.text_parts = []

    def get_text(self, exclude_tags=('button', 'svg', 'script', 'style', 'input', 'select', 'textarea')):
        if self.tag in exclude_tags:
            return ''
        parts = []
        for p in self.text_parts:
            if isinstance(p, str):
                parts.append(p)
            elif isinstance(p, DOMNode) and p.tag not in exclude_tags:
                text = p.get_text(exclude_tags)
                if text:
                    parts.append(text)
        return ' '.join(parts).strip()

class HTMLDOMBuilder(HTMLParser):
    def __init__(self):
        super().__init__()
        self.root = DOMNode('root')
        self.stack = [self.root]
        self.id_map = {}
        self.labels_for = {}  # for_id -> DOMNode
        self.controls = []

    def handle_starttag(self, tag, attrs):
        parent = self.stack[-1]
        node = DOMNode(tag, attrs, parent=parent)
        parent.children.append(node)
        parent.text_parts.append(node)

        elem_id = node.attrs.get('id')
        if elem_id:
            self.id_map[elem_id] = node

        if tag.lower() == 'label' and node.attrs.get('for'):
            self.labels_for[node.attrs.get('for')] = node

        if tag.lower() in ['input', 'select', 'textarea']:
            self.controls.append(node)

        if tag.lower() not in DOMNode.VOID_TAGS:
            self.stack.append(node)

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag in DOMNode.VOID_TAGS:
            return
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                self.stack = self.stack[:i]
                break

    def handle_data(self, data):
        cleaned = re.sub(r'\s+', ' ', data)
        if cleaned.strip():
            self.stack[-1].text_parts.append(cleaned)

def clean_label_text(text):
    if not text:
        return ''
    # Remove buttons embedded in labels (e.g. Send OTP, Verify OTP)
    text = re.sub(r'\b(Send OTP|Verify OTP|Resend OTP|Show Aadhaar number|Browse|Upload)\b', '', text, flags=re.I)
    # Remove telephone prefix indicators like +91
    text = re.sub(r'(\+91|\b\+91\b)', '', text)
    # Remove asterisks, colons, and formatting markers
    text = re.sub(r'[*:\t\r\n]+', ' ', text)
    text = re.sub(r'\s*-\s*-\s*$', '', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def find_label_for_control(node, builder):
    """
    10-tier cascading label resolver matching AutoForm AI formAdapters logic:
      1. aria-label (preferred for segmented inputs, e.g. 'Date of Birth — day')
      2. aria-labelledby (references an element ID)
      3. Explicit <label for="element_id">
      4. Wrapping <label> ancestor
      5. Preceding sibling in parent or table row <td>
      6. Fieldset <legend>
      7. Placeholder / Name / Title fallback
    """
    # 1. aria-label
    if node.attrs.get('aria-label'):
        return node.attrs['aria-label']

    # 2. aria-labelledby
    if node.attrs.get('aria-labelledby'):
        ref = builder.id_map.get(node.attrs['aria-labelledby'])
        if ref:
            t = ref.get_text()
            if t:
                return t

    # 3. Explicit label for="id"
    elem_id = node.attrs.get('id')
    if elem_id and elem_id in builder.labels_for:
        t = builder.labels_for[elem_id].get_text()
        # Skip generic file input placeholders like "No file chosen"
        if t and t.lower() not in ['no file chosen', 'choose file', 'browse', 'upload', 'select file']:
            return t

    # 4. Enclosing <label> tag
    curr = node.parent
    while curr and curr.tag != 'root':
        if curr.tag == 'label':
            t = curr.get_text()
            if t and t.lower() not in ['no file chosen', 'choose file', 'browse', 'upload', 'select file']:
                return t
        curr = curr.parent

    # 5. Preceding sibling in container, table cell, or parent form-group
    curr = node
    while curr and curr.parent and curr.parent.tag not in ['body', 'form', 'root']:
        parent = curr.parent
        # Look for preceding siblings with text
        if curr in parent.children:
            idx = parent.children.index(curr)
            if idx > 0:
                for prev in reversed(parent.children[:idx]):
                    prev_text = prev.get_text()
                    if prev_text and len(prev_text) > 1 and prev_text.lower() not in ['no file chosen', 'choose file', 'browse']:
                        # If select is salutation/title under a container like 'Candidate Name'
                        if node.attrs.get('name') in ['salutation', 'title', 'prefix'] or node.attrs.get('id') in ['salutation', 'title']:
                            return f"{prev_text} — Salutation"
                        return prev_text

        # Check for container labels in parent (e.g. <div class="form-group"><label>Title</label>...</div>)
        for ch in parent.children:
            if ch.tag in ['label', 'p', 'span'] and ch != curr and 'custom-file' not in ch.attrs.get('class', ''):
                ch_txt = ch.get_text()
                if ch_txt and len(ch_txt) > 2 and ch_txt.lower() not in ['no file chosen', 'choose file', 'browse']:
                    if node.attrs.get('name') in ['salutation', 'title', 'prefix'] or node.attrs.get('id') in ['salutation', 'title']:
                        return f"{ch_txt} — Salutation"
                    return ch_txt

        # Table row <td> check: <tr><td>Label</td><td><input></td></tr>
        if parent.tag == 'td' and parent.parent and parent.parent.tag == 'tr':
            tr = parent.parent
            if parent in tr.children:
                td_idx = tr.children.index(parent)
                if td_idx > 0:
                    for prev_td in reversed(tr.children[:td_idx]):
                        td_txt = prev_td.get_text()
                        if td_txt:
                            return td_txt
        curr = parent

    # 6. Fallbacks: placeholder, title, name
    return node.attrs.get('placeholder') or node.attrs.get('title') or node.attrs.get('name') or ''

def parse_html_to_questions(html_content):
    builder = HTMLDOMBuilder()
    builder.feed(html_content)

    questions = []
    radio_groups = {}
    checkbox_groups = {}

    ignored_types = {'hidden', 'submit', 'button', 'image', 'reset'}

    for node in builder.controls:
        tag = node.tag
        attrs = node.attrs
        elem_id = attrs.get('id', '')
        name = attrs.get('name', '')
        elem_type = attrs.get('type', 'text').lower()

        if elem_type in ignored_types:
            continue

        raw_label = find_label_for_control(node, builder)
        label = clean_label_text(raw_label)

        # Ignore honeypots, empty or ultra-short tags
        if not label or len(label) < 2:
            continue

        # Skip anti-CSRF tokens
        if any(token in label.lower() for token in ['csrf', '_token', '__requestverification']):
            continue

        # Group Radio inputs
        if elem_type == 'radio':
            group_key = name or label
            opt_val = attrs.get('value') or label
            if group_key not in radio_groups:
                radio_groups[group_key] = {
                    'question': label,
                    'type': 'multiple_choice',
                    'options': []
                }
            if opt_val not in radio_groups[group_key]['options']:
                radio_groups[group_key]['options'].append(opt_val)
            continue

        # Group Checkboxes with the same name (or handle standalone agreement)
        if elem_type == 'checkbox':
            if name:
                group_key = name
                opt_val = attrs.get('value') or label
                if group_key not in checkbox_groups:
                    checkbox_groups[group_key] = {
                        'question': label,
                        'type': 'checkboxes',
                        'options': []
                    }
                if opt_val not in checkbox_groups[group_key]['options']:
                    checkbox_groups[group_key]['options'].append(opt_val)
                continue
            else:
                # Standalone checkbox (e.g. consent or confirmation)
                questions.append({
                    'id': elem_id or name or f'chk_{len(questions) + 1}',
                    'question': label,
                    'type': 'checkboxes',
                    'options': ['I agree / Yes']
                })
                continue

        # Dropdowns (<select>)
        if tag == 'select':
            opts = []
            for child in node.children:
                if child.tag == 'option':
                    opt_txt = child.get_text().strip()
                    # Skip placeholder prompts like "--Select--", "Choose...", etc.
                    if opt_txt and not opt_txt.lower().startswith(('select', 'choose', '--', 're-select', 'dd', 'mm', 'yyyy')):
                        opts.append(opt_txt)

            questions.append({
                'id': elem_id or name or f'sel_{len(questions) + 1}',
                'question': label,
                'type': 'dropdown',
                'options': opts
            })
            continue

        # Multi-line text (<textarea>)
        if tag == 'textarea':
            questions.append({
                'id': elem_id or name or f'txt_{len(questions) + 1}',
                'question': label,
                'type': 'paragraph',
                'options': []
            })
            continue

        # Standard Inputs
        input_type_map = {
            'text': 'short_answer',
            'email': 'short_answer',
            'number': 'short_answer',
            'tel': 'short_answer',
            'password': 'short_answer',
            'date': 'date_picker',
            'file': 'file_upload'
        }
        questions.append({
            'id': elem_id or name or f'inp_{len(questions) + 1}',
            'question': label,
            'type': input_type_map.get(elem_type, 'short_answer'),
            'options': []
        })

    # Merge Radio groups
    for g in radio_groups.values():
        if len(g['options']) > 0:
            questions.append({
                'id': f'radio_{len(questions) + 1}',
                'question': g['question'],
                'type': 'multiple_choice',
                'options': g['options']
            })

    # Merge Checkbox groups
    for g in checkbox_groups.values():
        if len(g['options']) > 0:
            questions.append({
                'id': f'chk_group_{len(questions) + 1}',
                'question': g['question'],
                'type': 'checkboxes',
                'options': g['options']
            })

    return questions

def fetch_url(url):
    print(f"\n🌐 Fetching page from: {url}")
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE

    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
        }
    )

    with urllib.request.urlopen(req, context=ctx, timeout=15) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.read().decode(charset, errors="replace")

def main():
    if len(sys.argv) < 2:
        print("Usage:")
        print("  From File: python3 scripts/scrape_html_form.py --file my_form.html")
        print("  From URL:  python3 scripts/scrape_html_form.py \"https://portal.gov/form\"")
        sys.exit(1)

    html_content = ""
    source_name = ""

    if sys.argv[1] == "--file":
        if len(sys.argv) < 3:
            print("Please provide a path to the HTML file: python3 scripts/scrape_html_form.py --file path/to/file.html")
            sys.exit(1)
        file_path = sys.argv[2]
        if not os.path.exists(file_path):
            print(f"❌ File not found: {file_path}")
            sys.exit(1)
        print(f"📂 Loading HTML file: {file_path}")
        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            html_content = f.read()
        source_name = os.path.basename(file_path)
    else:
        url = sys.argv[1]
        try:
            html_content = fetch_url(url)
            source_name = url
        except Exception as e:
            print(f"❌ Failed to fetch URL ({e}).")
            print("💡 Tip: If the portal is behind a login, OTP, or CAPTCHA:")
            print("   1. Open the form in your browser.")
            print("   2. Press Ctrl+S (Save As...) to save it as 'form.html'.")
            print("   3. Run: python3 scripts/scrape_html_form.py --file form.html")
            sys.exit(1)

    extracted = parse_html_to_questions(html_content)
    print(f"\n🎉 Successfully extracted {len(extracted)} form questions from {source_name}!\n")

    for i, q in enumerate(extracted[:20], 1):
        opt_str = f" ({len(q['options'])} options)" if q['options'] else ""
        print(f"  {i:2d}. [{q['type'].upper()}]{opt_str} {q['question']}")
    if len(extracted) > 20:
        print(f"  ... and {len(extracted) - 20} more fields.")

    # Append to existing scraped_questions.json or create new
    output_path = "scraped_questions.json"
    existing = []
    if os.path.exists(output_path):
        try:
            with open(output_path, "r", encoding="utf-8") as f:
                existing = json.load(f)
        except Exception:
            existing = []

    # Clean out any previous corrupted questions if needed (e.g., questions with placeholder numbers like '31', 'DEC')
    clean_existing = [
        q for q in existing 
        if q["question"] not in ["31", "DEC", "Driving License", "10-digit mobile", "your@email.com"]
        and not q["question"].startswith("Complete both the Personal Details")
    ]

    seen_questions = {q["question"].lower().strip() for q in clean_existing}
    added_count = 0
    for q in extracted:
        norm = q["question"].lower().strip()
        if norm not in seen_questions:
            clean_existing.append(q)
            seen_questions.add(norm)
            added_count += 1

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(clean_existing, f, indent=2, ensure_ascii=False)

    print(f"\n💾 Appended {added_count} new unique questions to {output_path} (Total clean questions now: {len(clean_existing)})")

if __name__ == "__main__":
    main()
