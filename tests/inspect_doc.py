import docx

doc = docx.Document('d:/VIT/dsa/DSAproject/2/26MCY0021_DSA_REPORT.docx')
print("Styles:")
for s in doc.styles:
    if s.type == docx.enum.style.WD_STYLE_TYPE.PARAGRAPH:
        if s.name in ['Normal', 'Heading 1', 'Heading 2', 'Heading 3']:
            print(f"Style: {s.name}, font: {s.font.name}, size: {s.font.size}")

# Check xml for w:rFonts
body_xml = doc._body._element.xml
if 'w:rFonts' in body_xml:
    import re
    fonts = re.findall(r'w:rFonts[^>]+', body_xml)
    print("Found rFonts:", set(fonts[:10]))

for p in doc.paragraphs[:15]:
    if p.text.strip():
        print(f"Text: {p.text[:40]} | Align: {p.alignment} | Runs: {len(p.runs)}")
        for r in p.runs:
            print(f"   Run text: {repr(r.text[:30])} | font: {r.font.name} | size: {r.font.size} | bold: {r.bold}")
