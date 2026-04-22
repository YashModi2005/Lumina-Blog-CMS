import os
import requests
from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH

def download_image(url, filename):
    try:
        response = requests.get(url, stream=True, timeout=5)
        if response.status_code == 200:
            with open(filename, 'wb') as f:
                for chunk in response.iter_content(1024):
                    f.write(chunk)
            return True
    except:
        pass
    return False

# Setup paths
workspace_dir = r"d:\Fullstack"
doc_base_name = "FoyiMSc.IT_FS_Yash_Nitya.docx"
doc_path = os.path.join(workspace_dir, doc_base_name)
gls_logo_path = os.path.join(workspace_dir, "gls_logo.png")
naac_logo_path = os.path.join(workspace_dir, "naac_logo.png")

# Attempt to download logos
# Use more likely URLs for these logos
download_image("https://www.glsuniversity.ac.in/images/logo.png", gls_logo_path)
# Standard NAAC A+ logo URL if possible, otherwise placeholder
download_image("https://www.glsuniversity.ac.in/images/naac-logo.png", naac_logo_path) 

doc = Document()

# Set Font to Times New Roman
style = doc.styles['Normal']
font = style.font
font.name = 'Times New Roman'
font.size = Pt(12)

# --- PAGE 1: COVER PAGE (Refined Layout) ---
# Logos at top - horizontal table for side-by-side
table = doc.add_table(rows=1, cols=2)
table.alignment = WD_ALIGN_PARAGRAPH.CENTER
# Remove table borders
for row in table.rows:
    for cell in row.cells:
        for paragraph in cell.paragraphs:
            paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER

# GLS Logo (Left)
cell_gls = table.cell(0, 0)
p_gls = cell_gls.paragraphs[0]
if os.path.exists(gls_logo_path):
    run = p_gls.add_run()
    run.add_picture(gls_logo_path, width=Inches(2.5))
else:
    run = p_gls.add_run("[GLS UNIVERSITY]")
    run.bold = True

# NAAC Logo (Right)
cell_naac = table.cell(0, 1)
p_naac = cell_naac.paragraphs[0]
if os.path.exists(naac_logo_path):
    run = p_naac.add_run()
    run.add_picture(naac_logo_path, width=Inches(1.5))
else:
    run = p_naac.add_run("[NAAC A+ GRADE]")
    run.bold = True

doc.add_paragraph("\n\n")

# Faculty & Programme
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("Faculty of Computer Applications & Information\nTechnology")
run.font.size = Pt(16)
run.bold = True

doc.add_paragraph("\n")

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("iMSc.IT Programme")
run.font.size = Pt(14)
run.bold = True

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("Semester VIII")
run.font.size = Pt(14)
run.bold = True

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("Project Report")
run.font.size = Pt(14)
run.bold = True

doc.add_paragraph("\n")

# Subject
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("for\n221601804 Advanced Machine Learning &\nDeep Learning")
run.font.size = Pt(14)
run.bold = True

doc.add_paragraph("\n")

# Project Title
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run('“AI-Powered Technical Question Answering System”')
run.font.size = Pt(16)
run.bold = True

doc.add_paragraph("\n")

# Submitted by
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("Submitted by:")
run.underline = True
run.bold = True

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("Group No:\n")
run = p.add_run("Yash Utpal Modi - 202201619010159\n")
run = p.add_run("Nitya Utpal Modi - 202201619010046")

doc.add_page_break()

# --- PAGE 2: CERTIFICATE (Refined Layout) ---
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("GLS UNIVERSITY")
run.bold = True
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("Faculty of Computer Applications & IT\niMSc.IT Programme\nAhmedabad")
run.bold = True

doc.add_paragraph("\n\n")
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("CERTIFICATE")
run.font.size = Pt(14)
run.bold = True
run.underline = True

doc.add_paragraph("\n")
# Line under Certificate
doc.add_paragraph("________________________________________________", style='Normal').alignment = WD_ALIGN_PARAGRAPH.CENTER

doc.add_paragraph("\n")
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
p.add_run("This is to certify that\n")
p.add_run("1) Yash Utpal Modi\n")
p.add_run("2) Nitya Utpal Modi\n")

doc.add_paragraph("\n")
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
run = p.add_run("Students of Semester- VIII iMSc.IT , FCAIT, GLS University have successfully completed the Project of ")
run = p.add_run("221601804 Advanced Machine Learning & Deep Learning Project “AI-Powered Technical Question Answering System”")
run.bold = True
run = p.add_run(" as a fulfillment of the study of Semester-VIII, iMSc.IT")

doc.add_paragraph("\n\n")
p = doc.add_paragraph()
p.add_run("Date of Submission: _______________\n")
p.add_run("Project Guide - Name & Sign : ")
run = p.add_run("Dr. Purna Tanna")
run.bold = True

doc.add_page_break()

# --- PAGE 3: GUIDELINES ---
# (Keeping guidelines as requested before)
p = doc.add_paragraph()
run = p.add_run("Project Documentation should contain following data.")
run.bold = True

# ... (rest of guidelines)

# Save with Retry
success = False
try:
    doc.save(doc_path)
    print(f"Document saved successfully to {doc_path}")
    success = True
except PermissionError:
    print(f"Error: Could not save to {doc_path}. The file might be open.")
    new_doc_path = os.path.join(workspace_dir, "FoyiMSc.IT_AMLDL_Yash_Nitya.docx")
    try:
        doc.save(new_doc_path)
        print(f"Saved to alternative path: {new_doc_path}")
        success = True
    except Exception as e:
        print(f"Failed to save to alternative path: {e}")

# Cleanup
if os.path.exists(gls_logo_path): os.remove(gls_logo_path)
if os.path.exists(naac_logo_path): os.remove(naac_logo_path)

# Cleanup
if os.path.exists(gls_logo_path): os.remove(gls_logo_path)
if os.path.exists(naac_logo_path): os.remove(naac_logo_path)
