"""Test form 'questionnaire': labels followed by blank space, two persons side by side, property address.
Builds samples/formulaires/word-questionnaire-deux-colonnes.docx, its PDF twin and an old-format .doc
(needs python-docx and LibreOffice)."""
import os, subprocess, shutil
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_TAB_ALIGNMENT

OUT = os.path.join(os.path.dirname(__file__), '..', 'samples', 'formulaires')
d = Document()
st = d.styles['Normal']; st.font.name = 'Calibri'; st.font.size = Pt(10)
for s in d.sections: s.left_margin = s.right_margin = Cm(1.6); s.top_margin = Cm(1.5)

h = d.add_paragraph(); r = h.add_run("QUESTIONNAIRE ACQUÉREUR"); r.bold = True; r.font.size = Pt(15); r.font.color.rgb = RGBColor(0x1A, 0x23, 0x7E)
d.add_paragraph("Ce questionnaire est à remplir par l'acquéreur et à retourner à l'étude avant la signature de l'acte.")

rows = ["Nom", "Prénoms", "Date de naissance", "Lieu de naissance\tcode postal", "Profession", "Nationalité", "", "Adresse postale",
        "tél. domicile\tportable", "e-mail"]
t = d.add_table(rows=len(rows) + 1, cols=3)
t.autofit = False
W = (Cm(8.6), Cm(0.6), Cm(8.6))
for i, col in enumerate(t.columns): col.width = W[i]
for row in t.rows:
    for i, c in enumerate(row.cells): c.width = W[i]
for c, title in ((0, "ACQUÉREUR 1"), (2, "ACQUÉREUR 2")):
    p = t.rows[0].cells[c].paragraphs[0]; r = p.add_run(title); r.bold = True; r.font.color.rgb = RGBColor(0x2E, 0x75, 0xB6)
for i, lab in enumerate(rows, start=1):
    for c in (0, 2):
        p = t.rows[i].cells[c].paragraphs[0]
        p.paragraph_format.space_after = Pt(6)
        if '\t' in lab: p.paragraph_format.tab_stops.add_tab_stop(Cm(5.2), WD_TAB_ALIGNMENT.LEFT)
        if lab: p.add_run(lab)

d.add_paragraph()
h = d.add_paragraph(); r = h.add_run("ADRESSE DU BIEN ACHETÉ"); r.bold = True; r.font.color.rgb = RGBColor(0x2E, 0x75, 0xB6)
p = d.add_paragraph("Adresse :")
p = d.add_paragraph(); p.paragraph_format.tab_stops.add_tab_stop(Cm(5), WD_TAB_ALIGNMENT.LEFT); p.add_run("Code postal :\tCommune :")
d.add_paragraph()
d.add_paragraph("Fait à ................................................ le ................................")

name = 'word-questionnaire-deux-colonnes'
docx = os.path.join(OUT, name + '.docx'); d.save(docx)
tmp = '/tmp/paraph-q'; os.makedirs(tmp, exist_ok=True)
subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', tmp, docx], check=True, capture_output=True)
shutil.move(os.path.join(tmp, name + '.pdf'), os.path.join(OUT, 'pdf-sans-champs-questionnaire-deux-colonnes.pdf'))
subprocess.run(['soffice', '--headless', '--convert-to', 'doc', '--outdir', tmp, docx], check=True, capture_output=True)
shutil.move(os.path.join(tmp, name + '.doc'), os.path.join(OUT, '..', 'ancien-format-word-97.doc'))
print('ok')
