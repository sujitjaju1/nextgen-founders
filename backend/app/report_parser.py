import pdfplumber
import re

REFERENCE_RANGES = {
    'HbA1c':                (0,     5.7,   '%',       'Below 5.7 normal'),
    'ABG':                  (90,    120,   'mg/dL',   'Good control 90-120'),
    'Total Cholesterol':    (0,     200,   'mg/dL',   'Desirable <200'),
    'HDL':                  (40,    60,    'mg/dL',   '40-60 normal'),
    'LDL':                  (0,     100,   'mg/dL',   'Optimal <100'),
    'Triglycerides':        (0,     150,   'mg/dL',   'Normal <150'),
    'VLDL':                 (5,     40,    'mg/dL',   '5-40 normal'),
    'Non-HDL':              (0,     160,   'mg/dL',   '<160'),
    'TC/HDL Ratio':         (3,     5,     'ratio',   '3-5'),
    'Trig/HDL Ratio':       (0,     3.12,  'ratio',   '<3.12'),
    'Homocysteine':         (0,     15,    'umol/L',  '<15 normal'),
    'hs-CRP':               (0,     1.0,   'mg/L',    '<1 low risk'),
    'Troponin I':           (0,     6,     'pg/mL',   '<6 low risk male'),
    'Lp(a)':                (0,     30,    'mg/dL',   '<30 normal'),
    'Apo-A1':               (86,    152,   'mg/dL',   '86-152 male'),
    'Apo-B':                (56,    145,   'mg/dL',   '56-145 male'),
    'SGOT':                 (0,     35,    'U/L',     '<35'),
    'SGPT':                 (0,     45,    'U/L',     '<45'),
    'GGT':                  (0,     55,    'U/L',     '<55'),
    'Bilirubin Total':      (0.3,   1.2,   'mg/dL',   '0.3-1.2'),
    'Bilirubin Direct':     (0,     0.3,   'mg/dL',   '<0.3'),
    'Alkaline Phosphatase': (45,    129,   'U/L',     '45-129'),
    'Albumin':              (3.2,   4.8,   'g/dL',    '3.2-4.8'),
    'Protein Total':        (5.7,   8.2,   'g/dL',    '5.7-8.2'),
}

CATEGORIES = {
    'Blood Sugar':   ['HbA1c', 'ABG'],
    'Lipid Profile': ['Total Cholesterol', 'HDL', 'LDL', 'Triglycerides',
                      'VLDL', 'Non-HDL', 'TC/HDL Ratio', 'Trig/HDL Ratio'],
    'Cardiac Risk':  ['Homocysteine', 'hs-CRP', 'Troponin I', 'Lp(a)', 'Apo-A1', 'Apo-B'],
    'Liver':         ['SGOT', 'SGPT', 'GGT', 'Bilirubin Total',
                      'Bilirubin Direct', 'Alkaline Phosphatase', 'Albumin', 'Protein Total'],
}

def extract_text(pdf_path):
    with pdfplumber.open(pdf_path) as pdf:
        return "\n".join(
            page.extract_text() for page in pdf.pages if page.extract_text()
        )

def parse_report(text):
    patterns = {
        'HbA1c':                r'HbA1c\s+H\.P\.L\.C\s+([\d.]+)',
        'ABG':                  r'AVERAGE BLOOD GLUCOSE[^\n]*?([\d.]+)\s*mg/dL',
        'Total Cholesterol':    r'TOTAL CHOLESTEROL\s+PHOTOMETRY\s+([\d.]+)',
        'HDL':                  r'HDL CHOLESTEROL.*?PHOTOMETRY\s+([\d.]+)',
        'LDL':                  r'LDL CHOLESTEROL.*?PHOTOMETRY\s+([\d.]+)',
        'Triglycerides':        r'TRIGLYCERIDES\s+PHOTOMETRY\s+([\d.]+)',
        'VLDL':                 r'VLDL CHOLESTEROL\s+CALCULATED\s+([\d.]+)',
        'Non-HDL':              r'NON-HDL CHOLESTEROL\s+CALCULATED\s+([\d.]+)',
        'TC/HDL Ratio':         r'TC/ HDL CHOLESTEROL RATIO\s+CALCULATED\s+([\d.]+)',
        'Trig/HDL Ratio':       r'TRIG / HDL RATIO\s+CALCULATED\s+([\d.]+)',
        'Homocysteine':         r'HOMOCYSTEINE\s+PHOTOMETRY\s+([\d.]+)',
        'hs-CRP':               r'HIGH SENSITIVITY C-REACTIVE PROTEIN.*?IMMUNOTURBIDIMETRY\s+([\d.]+)',
        'Troponin I':           r'TROPONIN I HEART ATTACK RISK\s+C\.M\.I\.A\s+([\d.]+)',
        'Lp(a)':                r'Lipoprotein \(a\).*?IMMUNOTURBIDIMETRY\s+([\d.]+)',
        'Apo-A1':               r'APOLIPOPROTEIN - A1.*?IMMUNOTURBIDIMETRY\s+([\d.]+)',
        'Apo-B':                r'APOLIPOPROTEIN - B.*?IMMUNOTURBIDIMETRY\s+([\d.]+)',
        'SGOT':                 r'ASPARTATE AMINOTRANSFERASE.*?PHOTOMETRY\s+([\d.]+)',
        'SGPT':                 r'ALANINE TRANSAMINASE.*?PHOTOMETRY\s+([\d.]+)',
        'GGT':                  r'GAMMA GLUTAMYL TRANSFERASE.*?PHOTOMETRY\s+([\d.]+)',
        'Bilirubin Total':      r'BILIRUBIN - TOTAL\s+PHOTOMETRY\s+([\d.]+)',
        'Bilirubin Direct':     r'BILIRUBIN -DIRECT\s+PHOTOMETRY\s+([\d.]+)',
        'Alkaline Phosphatase': r'ALKALINE PHOSPHATASE\s+PHOTOMETRY\s+([\d.]+)',
        'Albumin':              r'ALBUMIN - SERUM\s+PHOTOMETRY\s+([\d.]+)',
        'Protein Total':        r'PROTEIN - TOTAL\s+PHOTOMETRY\s+([\d.]+)',
    }

    date_match = re.search(r'Sample Collected on.*?:?\s*(\d{2}\s+\w+\s+\d{4})', text)

    result = {
        'date': date_match.group(1).strip() if date_match else 'Unknown',
        'tests': {}
    }

    for name, pattern in patterns.items():
        match = re.search(pattern, text, re.IGNORECASE | re.DOTALL)
        if match:
            result['tests'][name] = float(match.group(1))

    return result

def get_status(test_name, value):
    if test_name not in REFERENCE_RANGES:
        return 'unknown'
    low, high, _, _ = REFERENCE_RANGES[test_name]
    if value < low or value > high:
        return 'out'
    if high > 0 and value > high * 0.9:
        return 'warn'
    return 'normal'

def compare_reports(data1, data2):
    tests1 = data1['tests']
    tests2 = data2['tests']
    all_tests = sorted(set(tests1) | set(tests2))

    comparison = []
    for test in all_tests:
        v1 = tests1.get(test)
        v2 = tests2.get(test)
        ref = REFERENCE_RANGES.get(test)

        delta = None
        delta_pct = None
        if v1 is not None and v2 is not None and v1 != 0:
            delta = round(v2 - v1, 2)
            delta_pct = round(((v2 - v1) / v1) * 100, 1)

        comparison.append({
            'test':      test,
            'unit':      ref[2] if ref else '',
            'ref_low':   ref[0] if ref else None,
            'ref_high':  ref[1] if ref else None,
            'ref_label': ref[3] if ref else '',
            'value1':    v1,
            'value2':    v2,
            'delta':     delta,
            'delta_pct': delta_pct,
            'status1':   get_status(test, v1) if v1 is not None else 'missing',
            'status2':   get_status(test, v2) if v2 is not None else 'missing',
            'category':  next(
                (cat for cat, tests in CATEGORIES.items() if test in tests), 'Other'
            ),
        })

    return {
        'date1':      data1['date'],
        'date2':      data2['date'],
        'comparison': comparison,
        'categories': list(CATEGORIES.keys()),
    }
