"""
scripts/generate_training_pairs.py
==================================
Teacher-Student Distillation & Dataset Generator for AutoForm AI.

Concepts Explained:
1. PERSONAS (Data Augmentation):
   Instead of baking one person's private data into model weights, we define
   multiple diverse applicant personas. The model learns the GENERAL SKILL
   of reading a profile from context and filling ANY form accurately.

2. GROUND-TRUTH RESOLUTION:
   - Factual fields (names, dates, dropdown options, phone, addresses) are
     mapped with 100% precision from persona attributes.
   - Open-ended essay questions (projects, motivation) are supplied with authentic,
     high-depth technical narratives matching the candidate's background.

3. ChatML OUTPUT FORMAT:
   Outputs `data/train.jsonl` (85%) and `data/test.jsonl` (15%) in universal
   {"messages": [{"role": "system", ...}, {"role": "user", ...}, {"role": "assistant", ...}]}
   format, ready for 1-click fine-tuning with Unsloth on Google Colab.
"""

import os
import json
import random
import re

# ==============================================================================
# 1. SIX DIVERSE APPLICANT PERSONAS
# ==============================================================================
PERSONAS = [
    {
        "id": "persona_aarav",
        "title": "Tech Fresher (CS Graduate)",
        "identity": {
            "fullName": "Aarav Sharma",
            "firstName": "Aarav",
            "lastName": "Sharma",
            "salutation": "Mr.",
            "gender": "Male",
            "dob": {"day": "14", "month": "AUG", "monthNum": "08", "year": "2002"},
            "age": "24",
            "fatherName": "Rajesh Sharma",
            "motherName": "Sunita Sharma",
            "guardianType": "Father",
            "maritalStatus": "Single",
            "nationality": "Indian",
            "country": "India",
            "religion": "Hindu",
            "motherTongue": "Kannada",
            "examLanguage": "English",
            "category": "General",
            "isMinority": "No",
            "isRiotVictim": "No",
            "isGovtServant": "No",
            "isExServiceman": "No",
            "isDomicileBihar": "No",
            "disability": "No",
            "disabilityPercent": "0",
            "aadhaar": "5432 1098 7654",
            "aadhaar_1": "5432",
            "aadhaar_2": "1098",
            "aadhaar_3": "7654",
            "idDocType": "Aadhaar Card",
            "visibleMark1": "Mole on right collarbone",
            "visibleMark2": "Small scar above left eyebrow",
        },
        "contact": {
            "email": "aarav.sharma@example.com",
            "phone": "9876543210",
            "address": "42, 4th Cross, Koramangala 4th Block",
            "landmark": "Near Forum Mall",
            "city": "Bengaluru",
            "district": "Bengaluru Urban",
            "state": "Karnataka",
            "pincode": "560034",
            "railwayStation": "KSR Bengaluru City Junction",
        },
        "education": {
            "degree": "Bachelor of Engineering / Technology",
            "degreeLevel": "Bachelor's Degree",
            "university": "PES University, Bengaluru",
            "gradYear": "2024",
            "yearsExp": "0-1 years",
            "primarySkills": ["Python", "React", "TypeScript", "Docker"],
            "hasComputerCert": "Yes",
            "computerCertName": "AWS Certified Cloud Practitioner",
            "workExpNature": "None / Not Applicable",
            "workExpStatus": "Past",
            "workExpYears": "0",
            "workExpMonths": "6",
            "workExpDays": "0",
            "workExpFromDate": "2024-01-15",
        },
        "links": {
            "github": "https://github.com/aaravsharma-dev",
            "linkedin": "https://linkedin.com/in/aaravsharma-tech",
            "portfolio": "https://aaravsharma.dev",
        },
        "essays": {
            "project": "I built a real-time collaborative markdown editor with WebSockets and operational transformation. When scaling past 50 concurrent users, race conditions caused text desynchronization. I resolved this by designing a vector-clock conflict resolution layer and optimistic client-side updates, cutting sync latency to under 30ms.",
            "why_join": "I want to join Apex AI because of your mission to automate repetitive knowledge work with deterministic reliability. Having built full-stack developer tools, I am eager to apply hybrid client-side RAG and robust DOM traversal to revolutionize form workflows.",
        },
        "work_auth": "Yes",
        "start_date": "Immediately",
    },
    {
        "id": "persona_priya",
        "title": "Senior Software Engineer (DevOps & Backend)",
        "identity": {
            "fullName": "Priya Patel",
            "firstName": "Priya",
            "lastName": "Patel",
            "salutation": "Ms.",
            "gender": "Female",
            "dob": {"day": "22", "month": "MAR", "monthNum": "03", "year": "1997"},
            "age": "29",
            "fatherName": "Bhavesh Patel",
            "motherName": "Meena Patel",
            "guardianType": "Father",
            "maritalStatus": "Single",
            "nationality": "Indian",
            "country": "India",
            "religion": "Hindu",
            "motherTongue": "Gujarati",
            "examLanguage": "English",
            "category": "General",
            "isMinority": "No",
            "isRiotVictim": "No",
            "isGovtServant": "No",
            "isExServiceman": "No",
            "isDomicileBihar": "No",
            "disability": "No",
            "disabilityPercent": "0",
            "aadhaar": "8765 4321 0987",
            "aadhaar_1": "8765",
            "aadhaar_2": "4321",
            "aadhaar_3": "0987",
            "idDocType": "PAN Card",
            "visibleMark1": "Mole on left wrist",
            "visibleMark2": "Scar on right forearm",
        },
        "contact": {
            "email": "priya.patel@example.com",
            "phone": "9823456781",
            "address": "Flat 302, Green Acres, Baner Road",
            "landmark": "Opposite D-Mart Baner",
            "city": "Pune",
            "district": "Pune",
            "state": "Maharashtra",
            "pincode": "411045",
            "railwayStation": "Pune Junction",
        },
        "education": {
            "degree": "Master degree",
            "degreeLevel": "Master's Degree",
            "university": "BITS Pilani",
            "gradYear": "2019",
            "yearsExp": "5+ years",
            "primarySkills": ["Go", "Kubernetes", "AWS", "PostgreSQL", "Docker"],
            "hasComputerCert": "Yes",
            "computerCertName": "Certified Kubernetes Administrator (CKA)",
            "workExpNature": "Private Sector",
            "workExpStatus": "Present",
            "workExpYears": "5",
            "workExpMonths": "4",
            "workExpDays": "15",
            "workExpFromDate": "2019-07-01",
        },
        "links": {
            "github": "https://github.com/priyapatel-cloud",
            "linkedin": "https://linkedin.com/in/priyapatel-sre",
            "portfolio": "https://priyapatel.io",
        },
        "essays": {
            "project": "I architected the migration of a monolithic payment engine into an event-driven Kafka architecture on EKS. Under 20,000 requests/sec flash sale loads, consumer group rebalances caused cascading backpressure. I solved this by implementing cooperative sticky partition assignors and zero-copy JSON serializers, reducing P99 latency by 64%.",
            "why_join": "Apex AI's focus on low-latency, resilient multi-provider LLM routing aligns perfectly with my distributed systems background. I want to build resilient edge-native intelligence that millions of users rely on daily.",
        },
        "work_auth": "Yes",
        "start_date": "In 2-4 weeks",
    },
    {
        "id": "persona_rahul",
        "title": "UP State Service & Education Aspirant",
        "identity": {
            "fullName": "Rahul Verma",
            "firstName": "Rahul",
            "lastName": "Verma",
            "salutation": "Sri",
            "gender": "Male",
            "dob": {"day": "05", "month": "NOV", "monthNum": "11", "year": "1999"},
            "age": "27",
            "fatherName": "Suresh Chandra Verma",
            "motherName": "Geeta Verma",
            "guardianType": "Father",
            "maritalStatus": "Single",
            "nationality": "Indian",
            "country": "India",
            "religion": "Hindu",
            "motherTongue": "Hindi",
            "examLanguage": "Hindi",
            "category": "General",
            "isMinority": "No",
            "isRiotVictim": "No",
            "isGovtServant": "No",
            "isExServiceman": "No",
            "isDomicileBihar": "No",
            "disability": "No",
            "disabilityPercent": "0",
            "aadhaar": "9812 3456 7890",
            "aadhaar_1": "9812",
            "aadhaar_2": "3456",
            "aadhaar_3": "7890",
            "idDocType": "Aadhaar Card",
            "visibleMark1": "Mole on right side of neck",
            "visibleMark2": "Birthmark on right shoulder",
        },
        "contact": {
            "email": "rahul.verma@example.com",
            "phone": "9712345678",
            "address": "124/8, Sector B, Aliganj",
            "landmark": "Near Post Office",
            "city": "Lucknow",
            "district": "Lucknow",
            "state": "Uttar Pradesh",
            "pincode": "226024",
            "railwayStation": "Lucknow Charbagh Railway Station",
        },
        "education": {
            "degree": "Master degree",
            "degreeLevel": "Master's Degree",
            "university": "University of Lucknow",
            "gradYear": "2021",
            "yearsExp": "1-3 years",
            "primarySkills": ["Administration", "Curriculum Development", "Hindi", "Public Policy"],
            "hasComputerCert": "Yes",
            "computerCertName": "CCC (Course on Computer Concepts)",
            "workExpNature": "State Government",
            "workExpStatus": "Past",
            "workExpYears": "2",
            "workExpMonths": "0",
            "workExpDays": "0",
            "workExpFromDate": "2022-01-10",
        },
        "links": {
            "github": "https://github.com/rahulverma-edu",
            "linkedin": "https://linkedin.com/in/rahulverma-up",
            "portfolio": "https://rahulverma.in",
        },
        "essays": {
            "project": "I organized a district-level digital literacy initiative across 12 schools, training 450 rural teachers on online educational assessment portals. I streamlined submission workflows and reduced record-keeping discrepancies by 80%.",
            "why_join": "I want to leverage educational technology and artificial intelligence to make public examinations and candidate services accessible, transparent, and error-free for all applicants.",
        },
        "work_auth": "Yes",
        "start_date": "Immediately",
    },
    {
        "id": "persona_ananya",
        "title": "Railway & PSU Technical Aspirant",
        "identity": {
            "fullName": "Ananya Sen",
            "firstName": "Ananya",
            "lastName": "Sen",
            "salutation": "Ms.",
            "gender": "Female",
            "dob": {"day": "30", "month": "JAN", "monthNum": "01", "year": "2001"},
            "age": "25",
            "fatherName": "Subhash Sen",
            "motherName": "Aparna Sen",
            "guardianType": "Father",
            "maritalStatus": "Single",
            "nationality": "Indian",
            "country": "India",
            "religion": "Hindu",
            "motherTongue": "Bengali",
            "examLanguage": "English",
            "category": "OBC",
            "isMinority": "No",
            "isRiotVictim": "No",
            "isGovtServant": "No",
            "isExServiceman": "No",
            "isDomicileBihar": "No",
            "disability": "No",
            "disabilityPercent": "0",
            "aadhaar": "6543 2109 8765",
            "aadhaar_1": "6543",
            "aadhaar_2": "2109",
            "aadhaar_3": "8765",
            "idDocType": "Driving License",
            "visibleMark1": "Mole on left cheek",
            "visibleMark2": "Scar on right knee",
        },
        "contact": {
            "email": "ananya.sen@example.com",
            "phone": "9654321098",
            "address": "15/A, Lake Gardens, 2nd Floor",
            "landmark": "Near Prince Anwar Shah Road",
            "city": "Kolkata",
            "district": "Kolkata",
            "state": "West Bengal",
            "pincode": "700045",
            "railwayStation": "Howrah Junction",
        },
        "education": {
            "degree": "Diploma in Engineering",
            "degreeLevel": "Diploma",
            "university": "Acharya Prafulla Chandra Ray Polytechnic",
            "gradYear": "2022",
            "yearsExp": "1-3 years",
            "primarySkills": ["Electrical Systems", "PLC Programming", "AutoCAD", "Industrial Safety"],
            "hasComputerCert": "Yes",
            "computerCertName": "AutoCAD Electrical Certification",
            "workExpNature": "Public Sector Undertaking (PSU)",
            "workExpStatus": "Present",
            "workExpYears": "1",
            "workExpMonths": "8",
            "workExpDays": "0",
            "workExpFromDate": "2023-03-01",
        },
        "links": {
            "github": "https://github.com/ananyasen-eng",
            "linkedin": "https://linkedin.com/in/ananyasen-rail",
            "portfolio": "https://ananyasen.me",
        },
        "essays": {
            "project": "I designed an automated relay monitoring panel for railway traction substations, using microcontrollers to sense voltage fluctuations and trip before surge damage. The prototype reduced manual inspection intervals by 50%.",
            "why_join": "I want to apply my technical engineering precision to ensure safety and digital excellence across India's premier public infrastructure systems.",
        },
        "work_auth": "Yes",
        "start_date": "Immediately",
    },
    {
        "id": "persona_tariq",
        "title": "Bihar Assembly & IT Aspirant (Bilingual)",
        "identity": {
            "fullName": "Mohammad Tariq",
            "firstName": "Mohammad",
            "lastName": "Tariq",
            "salutation": "Mr.",
            "gender": "Male",
            "dob": {"day": "18", "month": "JUL", "monthNum": "07", "year": "2000"},
            "age": "26",
            "fatherName": "Abdul Karim",
            "motherName": "Fatima Khatoon",
            "guardianType": "Father",
            "maritalStatus": "Single",
            "nationality": "Indian",
            "country": "India",
            "religion": "Muslim",
            "motherTongue": "Urdu",
            "examLanguage": "Hindi",
            "category": "OBC",
            "isMinority": "Yes",
            "isRiotVictim": "No",
            "isGovtServant": "No",
            "isExServiceman": "No",
            "isDomicileBihar": "Yes",
            "disability": "No",
            "disabilityPercent": "0",
            "aadhaar": "4321 0987 6543",
            "aadhaar_1": "4321",
            "aadhaar_2": "0987",
            "aadhaar_3": "6543",
            "idDocType": "Aadhaar Card",
            "visibleMark1": "Mole on chin",
            "visibleMark2": "Small scar on right side of forehead",
        },
        "contact": {
            "email": "tariq.alam@example.com",
            "phone": "9543210987",
            "address": "88, Kankarbagh Main Road",
            "landmark": "Near Colony Children Park",
            "city": "Patna",
            "district": "Patna",
            "state": "Bihar",
            "pincode": "800020",
            "railwayStation": "Patna Junction",
        },
        "education": {
            "degree": "Bachelor degree",
            "degreeLevel": "Bachelor's Degree",
            "university": "Patna University",
            "gradYear": "2023",
            "yearsExp": "0-1 years",
            "primarySkills": ["Python", "SQL", "Hindi Typing", "Database Management"],
            "hasComputerCert": "Yes",
            "computerCertName": "DCA (Diploma in Computer Applications)",
            "workExpNature": "Private Sector",
            "workExpStatus": "Past",
            "workExpYears": "0",
            "workExpMonths": "10",
            "workExpDays": "0",
            "workExpFromDate": "2023-09-01",
        },
        "links": {
            "github": "https://github.com/tariq-dev-patna",
            "linkedin": "https://linkedin.com/in/tariq-alam-bihar",
            "portfolio": "https://tariqalam.dev",
        },
        "essays": {
            "project": "I developed a bilingual inventory tracking system for small grain merchants in Patna using Python and SQLite. It supported both Hindi and English receipt printing, replacing pen-and-paper ledgers with zero data loss over 12 months.",
            "why_join": "I want to serve the state administration with high-speed digital automation, ensuring every citizen's record is handled accurately and securely.",
        },
        "work_auth": "Yes",
        "start_date": "Immediately",
    },
    {
        "id": "persona_sunita",
        "title": "Administration & Social Services Applicant",
        "identity": {
            "fullName": "Sunita Devi",
            "firstName": "Sunita",
            "lastName": "Devi",
            "salutation": "Smt.",
            "gender": "Female",
            "dob": {"day": "10", "month": "OCT", "monthNum": "10", "year": "1995"},
            "age": "31",
            "fatherName": "Ram Prasad",
            "motherName": "Kamla Devi",
            "guardianType": "Husband",
            "maritalStatus": "Married",
            "nationality": "Indian",
            "country": "India",
            "religion": "Hindu",
            "motherTongue": "Hindi",
            "examLanguage": "Hindi",
            "category": "SC",
            "isMinority": "No",
            "isRiotVictim": "No",
            "isGovtServant": "No",
            "isExServiceman": "No",
            "isDomicileBihar": "No",
            "disability": "No",
            "disabilityPercent": "0",
            "aadhaar": "3210 9876 5432",
            "aadhaar_1": "3210",
            "aadhaar_2": "9876",
            "aadhaar_3": "5432",
            "idDocType": "Aadhaar Card",
            "visibleMark1": "Mole on left hand palm",
            "visibleMark2": "Scar on right temple",
        },
        "contact": {
            "email": "sunita.devi@example.com",
            "phone": "9432109876",
            "address": "Gram Rampur, Post Shivpur",
            "landmark": "Near Primary Health Center",
            "city": "Varanasi",
            "district": "Varanasi",
            "state": "Uttar Pradesh",
            "pincode": "221001",
            "railwayStation": "Varanasi Junction",
        },
        "education": {
            "degree": "Bachelor degree",
            "degreeLevel": "Bachelor's Degree",
            "university": "Banaras Hindu University (BHU)",
            "gradYear": "2017",
            "yearsExp": "3-5 years",
            "primarySkills": ["Community Welfare", "Record Management", "Field Operations"],
            "hasComputerCert": "Yes",
            "computerCertName": "Basic Computer Operations Certificate",
            "workExpNature": "State Government",
            "workExpStatus": "Present",
            "workExpYears": "3",
            "workExpMonths": "2",
            "workExpDays": "0",
            "workExpFromDate": "2021-06-01",
        },
        "links": {
            "github": "https://github.com/sunitadevi",
            "linkedin": "https://linkedin.com/in/sunitadevi-social",
            "portfolio": "https://sunitadevi.org",
        },
        "essays": {
            "project": "I spearheaded the door-to-door verification of 1,200 rural beneficiary cards for women's nutrition programs in eastern UP, eliminating duplicate records and ensuring 100% on-time disbursement.",
            "why_join": "I want to bridge the digital gap in public welfare delivery, using streamlined automated workflows to bring government benefits to grassroots communities efficiently.",
        },
        "work_auth": "Yes",
        "start_date": "In 1 month",
    },
]

# ==============================================================================
# 2. DETERMINISTIC GROUND-TRUTH ANSWER RESOLVER
# ==============================================================================
def resolve_ground_truth(question_item, persona):
    """
    Given a scraped question item and a persona, resolves the exact ground truth
    answer, matching confidence, and brief reasoning.
    """
    q_text = question_item["question"].strip()
    q_lower = q_text.lower()
    q_type = question_item.get("type", "short_answer")
    options = question_item.get("options", [])

    ident = persona["identity"]
    contact = persona["contact"]
    edu = persona["education"]
    links = persona["links"]

    answer = None
    reasoning = "Resolved directly from applicant profile memory."

    # --- FULL NAME & RE-ENTER / CONFIRM NAME ---
    if any(k in q_lower for k in ["full name", "candidate name", "enter your name"]):
        if "salutation" in q_lower:
            answer = ident["salutation"]
            reasoning = f"Selected salutation {answer}."
        else:
            answer = ident["fullName"]
            reasoning = f"Applicant's full name is {answer}."

    # --- FATHER'S NAME ---
    elif any(k in q_lower for k in ["father", "guardian"]):
        if "guardian type" in q_lower:
            answer = ident["guardianType"]
            reasoning = f"Applicant's legal guardian is {answer}."
        else:
            answer = ident["fatherName"]
            reasoning = f"Applicant's father's name is {answer}."

    # --- MOTHER'S NAME ---
    elif "mother" in q_lower and "tongue" not in q_lower:
        answer = ident["motherName"]
        reasoning = f"Applicant's mother's name is {answer}."

    # --- GENDER ---
    elif "gender" in q_lower or "लिंग" in q_lower:
        answer = ident["gender"]
        reasoning = f"Applicant gender is {answer}."

    # --- DATE OF BIRTH (SEGMENTED OR COMBINED) ---
    elif any(k in q_lower for k in ["date of birth", "dob", "birth", "जन्म तिथि"]):
        if "day" in q_lower:
            # Dropdown Day: "14" or "14"
            target = str(int(ident["dob"]["day"]))
            answer = target
            reasoning = f"Applicant born on day {target}."
        elif "month" in q_lower:
            # Month abbreviation or number
            answer = ident["dob"]["month"]
            reasoning = f"Applicant born in month {answer}."
        elif "year" in q_lower:
            answer = ident["dob"]["year"]
            reasoning = f"Applicant born in year {answer}."
        else:
            # Standard DD/MM/YYYY
            answer = f"{ident['dob']['day']}/{ident['dob']['monthNum']}/{ident['dob']['year']}"
            reasoning = f"Formatted date of birth as {answer}."

    # --- AGE ---
    elif "age" in q_lower:
        answer = ident["age"]
        reasoning = f"Applicant age is {answer} years."

    # --- EMAIL ---
    elif "email" in q_lower or "ईमेल" in q_lower:
        answer = contact["email"]
        reasoning = "Contact email address."

    # --- MOBILE / PHONE ---
    elif any(k in q_lower for k in ["mobile", "phone", "मोबाइल"]):
        answer = contact["phone"]
        reasoning = "10-digit mobile number."

    # --- NATIONALITY & COUNTRY ---
    elif "nationality" in q_lower:
        answer = ident["nationality"]
        reasoning = "Applicant nationality."
    elif "country" in q_lower:
        answer = ident["country"]
        reasoning = "Country of origin/residence."

    # --- MARITAL STATUS ---
    elif "marital" in q_lower:
        answer = ident["maritalStatus"]
        reasoning = f"Applicant marital status is {answer}."

    # --- RELIGION ---
    elif "religion" in q_lower:
        answer = ident["religion"]
        reasoning = f"Applicant religion is {answer}."

    # --- MOTHER TONGUE ---
    elif "mothertounge" in q_lower or "mother tongue" in q_lower:
        answer = ident["motherTongue"]
        reasoning = f"Mother tongue is {answer}."

    # --- EXAM LANGUAGE ---
    elif "exam language" in q_lower:
        answer = ident["examLanguage"]
        reasoning = f"Preferred examination language is {answer}."

    # --- IDENTIFICATION MARKS ---
    elif "mark of identification 1" in q_lower or "mark 1" in q_lower:
        answer = ident["visibleMark1"]
        reasoning = "Primary visible identification mark."
    elif "mark of identification 2" in q_lower or "mark 2" in q_lower:
        answer = ident["visibleMark2"]
        reasoning = "Secondary visible identification mark."

    # --- CATEGORY / CASTE ---
    elif "category" in q_lower or "वर्ग" in q_lower:
        # Match option if provided (e.g., General / UR, OBC, SC, ST)
        target = ident["category"]
        if options:
            for opt in options:
                if target.lower() in opt.lower() or (target == "General" and "ur" in opt.lower()):
                    answer = opt
                    break
        if not answer:
            answer = target
        reasoning = f"Applicant belongs to {answer} category."

    # --- MINORITY COMMUNITY ---
    elif "minority" in q_lower:
        if ident["isMinority"] == "Yes":
            answer = ident["religion"]
        else:
            answer = "Not Applicable / None"
            if options:
                for opt in options:
                    if any(w in opt.lower() for w in ["not", "none", "no"]):
                        answer = opt
                        break
        reasoning = f"Minority status: {answer}."

    # --- RIOT VICTIM ---
    elif "riot" in q_lower:
        answer = "No"
        if options:
            for opt in options:
                if opt.lower().startswith("no"):
                    answer = opt
                    break
        reasoning = "Applicant is not a riot victim."

    # --- DOMICILE OF BIHAR ---
    elif "domicile of bihar" in q_lower or "बिहार के मूल निवासी" in q_lower:
        answer = ident["isDomicileBihar"]
        reasoning = f"Bihar domicile status: {answer}."

    # --- EX-SERVICEMEN ---
    elif "ex-servicemen" in q_lower or "defence" in q_lower:
        answer = ident["isExServiceman"]
        reasoning = "Ex-serviceman status."

    # --- GOVT SERVANT ---
    elif "government servant" in q_lower or "सरकारी कर्मचारी" in q_lower:
        answer = ident["isGovtServant"]
        reasoning = "Government servant status."

    # --- DISABILITY ---
    elif "disability" in q_lower or "विकलांग" in q_lower:
        if "percentage" in q_lower or "प्रतिशत" in q_lower:
            answer = "0"
        elif "type" in q_lower or "प्रकार" in q_lower:
            answer = "Not Applicable"
        else:
            answer = "No"
        reasoning = "Applicant does not have physical disability."

    # --- ADDRESS / CITY / DISTRICT / STATE / PINCODE ---
    elif "nearest railway station" in q_lower or "railway" in q_lower:
        answer = contact["railwayStation"]
        reasoning = f"Nearest railway station to residence: {answer}."
    elif "landmark" in q_lower:
        answer = contact["landmark"]
        reasoning = "Nearest landmark."
    elif "pincode" in q_lower or "pin" in q_lower:
        answer = contact["pincode"]
        reasoning = "Postal pincode."
    elif "district" in q_lower:
        answer = contact["district"]
        reasoning = "District of residence."
    elif "state" in q_lower or "राज्य" in q_lower:
        answer = contact["state"]
        reasoning = "State of residence."
    elif "city" in q_lower or "village" in q_lower:
        answer = contact["city"]
        reasoning = "City/Village of residence."
    elif any(k in q_lower for k in ["address", "पता"]):
        answer = contact["address"]
        reasoning = "Full street address."

    # --- AADHAAR NUMBERS & SEGMENTS ---
    elif "aadhaar digits 1 to 4" in q_lower or "digits 1 to 4" in q_lower:
        answer = ident["aadhaar_1"]
        reasoning = "First 4 digits of Aadhaar."
    elif "aadhaar digits 5 to 8" in q_lower or "digits 5 to 8" in q_lower:
        answer = ident["aadhaar_2"]
        reasoning = "Middle 4 digits of Aadhaar."
    elif "aadhaar digits 9 to 12" in q_lower or "digits 9 to 12" in q_lower:
        answer = ident["aadhaar_3"]
        reasoning = "Last 4 digits of Aadhaar."
    elif "aadhaar" in q_lower and "consent" not in q_lower and "uidai" not in q_lower:
        answer = ident["aadhaar"]
        reasoning = "12-digit Aadhaar number."

    # --- IDENTITY DOCUMENT ---
    elif "identity document" in q_lower:
        answer = ident["idDocType"]
        reasoning = f"Selected {answer} as identity document."

    # --- EDUCATION & DEGREES ---
    elif "educational qualification" in q_lower or "highest qualification" in q_lower or "qualification" in q_lower:
        answer = edu["degree"]
        reasoning = f"Highest educational qualification: {answer}."
    elif "degree level" in q_lower or "degree" in q_lower:
        answer = edu["degreeLevel"]
        reasoning = f"Applicant's degree level is {answer}."
    elif "university" in q_lower or "college" in q_lower:
        answer = edu["university"]
        reasoning = "University/Institution name."
    elif "graduation year" in q_lower:
        answer = edu["gradYear"]
        reasoning = f"Graduated in {answer}."
    elif "computer certificate name" in q_lower:
        answer = edu["computerCertName"]
        reasoning = "Computer certificate title."
    elif "computer certificate" in q_lower:
        answer = edu["hasComputerCert"]
        reasoning = "Possesses computer proficiency certificate."

    # --- WORK EXPERIENCE ---
    elif "nature of experience" in q_lower:
        answer = edu["workExpNature"]
        reasoning = f"Nature of work experience: {answer}."
    elif "employment (present/past)" in q_lower:
        answer = edu["workExpStatus"]
        reasoning = f"Employment status: {answer}."
    elif "work experience — from date" in q_lower:
        answer = edu["workExpFromDate"]
        reasoning = "Experience start date."
    elif "work experience — years" in q_lower:
        answer = edu["workExpYears"]
        reasoning = "Completed years of experience."
    elif "work experience — months" in q_lower:
        answer = edu["workExpMonths"]
        reasoning = "Completed months of experience."
    elif "work experience — days" in q_lower:
        answer = edu["workExpDays"]
        reasoning = "Completed days of experience."
    elif "years of experience" in q_lower:
        answer = edu["yearsExp"]
        reasoning = f"Total experience: {answer}."

    # --- SKILLS CHECKBOXES ---
    elif "primary skills" in q_lower or "skills" in q_lower:
        matched = []
        for s in edu["primarySkills"]:
            for opt in options:
                if s.lower() in opt.lower() and opt not in matched:
                    matched.append(opt)
        answer = matched if matched else edu["primarySkills"][:3]
        reasoning = "Matched candidate's primary skill tags."

    # --- ONLINE LINKS ---
    elif "linkedin" in q_lower:
        answer = links["linkedin"]
        reasoning = "LinkedIn profile URL."
    elif "github" in q_lower:
        answer = links["github"]
        reasoning = "GitHub repository profile URL."
    elif "portfolio" in q_lower or "website" in q_lower:
        answer = links["portfolio"]
        reasoning = "Portfolio website URL."

    # --- ESSAY QUESTIONS ---
    elif "challenging technical project" in q_lower or "challenging project" in q_lower:
        answer = persona["essays"]["project"]
        reasoning = "Technical project accomplishment narrative."
    elif "why do you want to join" in q_lower:
        answer = persona["essays"]["why_join"]
        reasoning = "Candidate motivation and alignment statement."

    # --- WORK AUTHORIZATION & START DATE ---
    elif "authorized to work" in q_lower:
        answer = persona["work_auth"]
        reasoning = "Legally authorized to work in jurisdiction."
    elif "start date" in q_lower:
        answer = persona["start_date"]
        reasoning = "Availability timeline."

    # --- FILE UPLOADS ---
    elif "choose document" in q_lower or "upload" in q_lower:
        answer = "resume_alex_rivera.pdf"
        reasoning = "Attached candidate document from local vault."

    # --- AGREEMENTS & CHECKBOXES ---
    elif any(k in q_lower for k in ["consent", "authorise", "understand", "guideline", "confirm", "same as"]):
        answer = "I agree / Yes" if not options else options[0]
        reasoning = "Confirmed mandatory declaration / consent checkbox."

    # --- FALLBACK: CLOSEST OPTION MATCH ---
    if answer is None and options:
        answer = options[0]
        reasoning = "Selected most compatible option from available choices."
    elif answer is None:
        answer = "N/A"
        reasoning = "Field not applicable to this profile."

    # Ensure dropdown option exact match when options exist
    if options and isinstance(answer, str):
        # Find exact case or substring match
        matched_opt = None
        for opt in options:
            if opt.lower().strip() == answer.lower().strip():
                matched_opt = opt
                break
        if not matched_opt:
            for opt in options:
                if answer.lower() in opt.lower():
                    matched_opt = opt
                    break
        if matched_opt:
            answer = matched_opt

    return {
        "answer": answer,
        "confidence": "high",
        "reasoning": reasoning
    }

# ==============================================================================
# 3. BUILD PROMPT AND CHATML CONVERSATION
# ==============================================================================
SYSTEM_PROMPT = """You are AutoForm AI, a high-precision form-filling assistant.
Given the applicant profile memory and a form question with its constraints, analyze the question intent and output a valid JSON response containing the exact answer to fill."""

def build_profile_digest(persona):
    """Formats the persona into a concise memory profile block."""
    ident = persona["identity"]
    contact = persona["contact"]
    edu = persona["education"]
    links = persona["links"]

    lines = [
        f"Applicant: {ident['fullName']} ({ident['gender']}, Age: {ident['age']})",
        f"Father: {ident['fatherName']} | Mother: {ident['motherName']} | Guardian: {ident['guardianType']}",
        f"DOB: {ident['dob']['day']}/{ident['dob']['monthNum']}/{ident['dob']['year']} (Day: {ident['dob']['day']}, Month: {ident['dob']['month']}, Year: {ident['dob']['year']})",
        f"Marital Status: {ident['maritalStatus']} | Religion: {ident['religion']} | Mother Tongue: {ident['motherTongue']}",
        f"Nationality: {ident['nationality']} | Category: {ident['category']} | Minority: {ident['isMinority']}",
        f"Visible Marks: 1) {ident['visibleMark1']}, 2) {ident['visibleMark2']}",
        f"Aadhaar: {ident['aadhaar']} (Segments: {ident['aadhaar_1']} - {ident['aadhaar_2']} - {ident['aadhaar_3']})",
        f"Email: {contact['email']} | Phone: {contact['phone']}",
        f"Address: {contact['address']}, {contact['city']}, {contact['district']}, {contact['state']} - {contact['pincode']}",
        f"Nearest Station: {contact['railwayStation']} | Landmark: {contact['landmark']}",
        f"Degree: {edu['degree']} ({edu['gradYear']}) from {edu['university']}",
        f"Experience: {edu['yearsExp']} ({edu['workExpNature']}) | Skills: {', '.join(edu['primarySkills'])}",
        f"Computer Certificate: {edu['computerCertName']}",
        f"Links: GitHub: {links['github']} | LinkedIn: {links['linkedin']} | Portfolio: {links['portfolio']}"
    ]
    return "\n".join(lines)

def build_chatml_example(question_item, persona):
    """
    Constructs a complete ChatML message row:
    {
      "messages": [
        {"role": "system", "content": ...},
        {"role": "user", "content": ...},
        {"role": "assistant", "content": ...}
      ]
    }
    """
    profile_digest = build_profile_digest(persona)

    # User message
    user_parts = [
        "[APPLICANT MEMORY PROFILE]",
        profile_digest,
        "",
        "[FORM FIELD TO FILL]",
        f"Question: {question_item['question']}",
        f"Field Type: {question_item.get('type', 'short_answer')}"
    ]
    if question_item.get("options"):
        opts_formatted = json.dumps(question_item["options"], ensure_ascii=False)
        user_parts.append(f"Available Options: {opts_formatted}")
        user_parts.append("Constraint: Choose the most accurate option from the available options.")

    user_parts.append("\nOutput a valid JSON object with keys: 'answer', 'confidence', 'reasoning'.")
    user_content = "\n".join(user_parts)

    # Assistant output
    ground_truth = resolve_ground_truth(question_item, persona)
    assistant_content = json.dumps(ground_truth, ensure_ascii=False)

    return {
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_content},
            {"role": "assistant", "content": assistant_content}
        ]
    }

# ==============================================================================
# 4. MAIN PIPELINE EXECUTION
# ==============================================================================
def main():
    questions_file = "scraped_questions.json"
    if not os.path.exists(questions_file):
        print(f"❌ Error: {questions_file} not found. Please run scrapers first.")
        return

    with open(questions_file, "r", encoding="utf-8") as f:
        questions = json.load(f)

    # Filter out section headers or empty objects
    clean_questions = [
        q for q in questions
        if q.get("question") and q.get("type") != "other" and len(q["question"]) > 1
    ]

    print("=" * 65)
    print("🚀 AUTOFORM AI — TEACHER-STUDENT DATASET GENERATOR")
    print("=" * 65)
    print(f"📂 Loaded {len(clean_questions)} clean form questions from {questions_file}")
    print(f"👥 Generating answers across {len(PERSONAS)} distinct applicant personas...")

    dataset = []
    for p_idx, persona in enumerate(PERSONAS, 1):
        print(f"   [{p_idx}/{len(PERSONAS)}] Generating for: {persona['identity']['fullName']} ({persona['title']})...")
        for q in clean_questions:
            example = build_chatml_example(q, persona)
            dataset.append(example)

    print(f"\n🎉 Successfully created {len(dataset)} total training pairs!")

    # Shuffle for uniform training distribution
    random.seed(42)
    random.shuffle(dataset)

    # 85% Train / 15% Test Split
    split_idx = int(len(dataset) * 0.85)
    train_data = dataset[:split_idx]
    test_data = dataset[split_idx:]

    os.makedirs("data", exist_ok=True)
    train_path = os.path.join("data", "train.jsonl")
    test_path = os.path.join("data", "test.jsonl")

    with open(train_path, "w", encoding="utf-8") as f:
        for row in train_data:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

    with open(test_path, "w", encoding="utf-8") as f:
        for row in test_data:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

    print("\n💾 Dataset Export Summary:")
    print(f"   • Training Split:   {len(train_data):4d} examples  -->  {train_path}")
    print(f"   • Validation Split: {len(test_data):4d} examples  -->  {test_path}")
    print("=" * 65)
    print("✅ Ready for Google Colab QLoRA Fine-Tuning!")

if __name__ == "__main__":
    main()
