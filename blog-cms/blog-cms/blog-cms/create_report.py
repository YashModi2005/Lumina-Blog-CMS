from docx import Document
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import os

def add_page_border(doc):
    """Adds a professional page border to all sections."""
    for section in doc.sections:
        sectPr = section._sectPr
        pgBorders = OxmlElement('w:pgBorders')
        pgBorders.set(qn('w:offsetFrom'), 'page')
        for border_name in ['top', 'left', 'bottom', 'right']:
            border_el = OxmlElement(f'w:{border_name}')
            border_el.set(qn('w:val'), 'single')
            border_el.set(qn('w:sz'), '4') 
            border_el.set(qn('w:space'), '24')
            border_el.set(qn('w:color'), 'auto')
            pgBorders.append(border_el)
        sectPr.append(pgBorders)

def add_image_section(doc, title, url, description, image_path):
    """Adds a titled image with URL and caption, sized for "Medium" 2-per-page look."""
    # Title
    p = doc.add_paragraph()
    run = p.add_run(title)
    run.bold = True
    run.font.size = Pt(13)
    p.space_before = Pt(4)
    
    # URL
    p = doc.add_paragraph()
    run = p.add_run(f"URL: {url}")
    run.font.size = Pt(10)
    run.italic = False
    p.space_after = Pt(2)
    
    # Image
    if os.path.exists(image_path):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run()
        # Adjusted width to ensure 2 fit on a page with URL/Caption
        run.add_picture(image_path, width=Inches(4.8))
        
        # Caption
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(f"Description: {description}")
        run.italic = True
        run.font.size = Pt(10)
        p.space_after = Pt(2)
    else:
        doc.add_paragraph(f"[Image Missing: {image_path}]")

def create_report(screenshots):
    doc = Document()
    
    # Set default font to Times New Roman
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Times New Roman'
    font.size = Pt(12)
    
    # -------------------------------------------------------------------------
    # COVER PAGE
    # -------------------------------------------------------------------------
    for _ in range(1): doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Faculty of Computer Applications & Information Technology"); run.bold = True; run.font.size = Pt(18)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("iMSc.IT Programme - Semester VIII"); run.bold = True; run.font.size = Pt(16)
    for _ in range(4): doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Project Report"); run.bold = True; run.font.size = Pt(14); run.underline = True
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("221601805 Full Stack Development - Practicals"); run.bold = True; run.font.size = Pt(14)
    for _ in range(4): doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("“Lumina | Blog CMS”"); run.bold = True; run.font.size = Pt(28)
    for _ in range(4): doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Submitted by:"); run.font.size = Pt(12); run.italic = True; run.underline = True
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Group Number: 12"); run.bold = True; run.font.size = Pt(14)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Yash Utpal modi (202201619010159)\nNitya Utpal modi (202201619010046)"); run.font.size = Pt(12)
    doc.add_page_break()
    
    # -------------------------------------------------------------------------
    # CERTIFICATE PAGE
    # -------------------------------------------------------------------------
    for _ in range(1): doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("GLS UNIVERSITY"); run.bold = True; run.font.size = Pt(18)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Faculty of Computer Applications & IT\nAhmedabad"); run.font.size = Pt(12)
    for _ in range(3): doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("CERTIFICATE"); run.bold = True; run.font.size = Pt(22); run.underline = True
    for _ in range(3): doc.add_paragraph()
    p = doc.add_paragraph(); run = p.add_run("This is to certify that"); run.font.size = Pt(13)
    p = doc.add_paragraph(); run = p.add_run("1) Yash Utpal modi\n2) Nitya Utpal modi"); run.font.size = Pt(13); run.bold = True
    doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    text = ("Students of Semester-VIII iMSc.IT, FCAIT, GLS University have successfully "
            "completed the Project of 221601805 Full Stack Development - Practicals “Lumina | Blog CMS” "
            "as a fulfillment of the study of Semester-VIII, iMSc.IT")
    run = p.add_run(text); run.font.size = Pt(13)
    for _ in range(3): doc.add_paragraph()
    p = doc.add_paragraph(); run = p.add_run("Date of Submission: ______________"); run.font.size = Pt(13)
    p = doc.add_paragraph(); run = p.add_run("Project Guide - Name & Sign: ______________"); run.font.size = Pt(13)
    doc.add_page_break()
    
    # -------------------------------------------------------------------------
    # INDEX (TOC)
    # -------------------------------------------------------------------------
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("Index / Table of Contents"); run.bold = True; run.font.size = Pt(18)
    doc.add_paragraph()
    def add_toc_row(doc, text, page):
        p = doc.add_paragraph(); run = p.add_run(text)
        dots = "." * (80 - len(text))
        run = p.add_run(f" {dots} {page}"); p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    toc_data = [
        ("• Introduction", "4"),
        ("  I. Project Objective", "4"),
        ("  II. Purpose", "4"),
        ("  III. Modules", "4"),
        ("2. User-side Screenshots", "5"),
        ("   2.1 User Home Page", "5"),
        ("   2.2 User Registration Page", "5"),
        ("   2.3 User Login Page", "6"),
        ("   2.4 Single Blog View Page", "6"),
        ("   2.5 User Profile Page", "7"),
        ("3. Admin-side Screenshots", "7"),
        ("   3.1 Admin Dashboard (Overview)", "7"),
        ("   3.2 Admin - Blog Management", "8"),
        ("   3.3 Admin - User Management", "8"),
        ("4. Conclusion", "9")
    ]
    for text, page in toc_data: add_toc_row(doc, text, page)
    doc.add_page_break()
    
    # -------------------------------------------------------------------------
    # INTRODUCTION
    # -------------------------------------------------------------------------
    p = doc.add_paragraph(); run = p.add_run("• Introduction"); run.bold = True; run.font.size = Pt(16)
    p = doc.add_paragraph(); run = p.add_run("I. Project Objective"); run.bold = True; run.font.size = Pt(14)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.add_run("The primary objective of the Lumina | Blog CMS project is to develop an efficient, secure, and user-friendly platform for content creators and readers. The application aims to streamline the process of drafting, publishing, and managing digital articles while providing a seamless reading experience for the end users.")
    
    p = doc.add_paragraph(); run = p.add_run("II. Purpose"); run.bold = True; run.font.size = Pt(14)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.add_run("The purpose of this application is to serve as a comprehensive content management system. It provides an intuitive interface for regular users to engage with content and specialized tools for administrators to oversee the entire content lifecycle, including user and blog management.")
    
    p = doc.add_paragraph(); run = p.add_run("III. Modules"); run.bold = True; run.font.size = Pt(14)
    p = doc.add_paragraph(); p.add_run("- Front end: Developed using Angular to provide a responsive and dynamic web interface.")
    p = doc.add_paragraph(); p.add_run("- Back end: Built with Node.js and Express to handle API requests and business logic.")
    p = doc.add_paragraph("- Database: Utilizes a structured JSON-based system for persistent and organized data storage.")
    doc.add_page_break()
    
    # -------------------------------------------------------------------------
    # SCREENSHOTS (2 PER PAGE)
    # -------------------------------------------------------------------------
    p = doc.add_paragraph(); run = p.add_run("2. User-side Screenshots"); run.bold = True; run.font.size = Pt(16)
    
    add_image_section(doc, "2.1 User Home Page", "http://localhost:4200/home", "Landing page showing a grid of latest blogs.", screenshots['homepage'])
    add_image_section(doc, "2.2 User Registration Page", "http://localhost:4200/register", "Account creation page for new users.", screenshots['register'])
    doc.add_page_break()
    
    add_image_section(doc, "2.3 User Login Page", "http://localhost:4200/login", "Secure login portal for registered members.", screenshots['login'])
    add_image_section(doc, "2.4 Single Blog View Page", "http://localhost:4200/blog/1", "Detailed view of an individual blog post.", screenshots['blog_view'])
    doc.add_page_break()
    
    add_image_section(doc, "2.5 User Profile Page", "http://localhost:4200/profile", "User-specific dashboard for account management.", screenshots['profile'])
    p = doc.add_paragraph(); run = p.add_run("3. Admin-side Screenshots"); run.bold = True; run.font.size = Pt(16)
    add_image_section(doc, "3.1 Admin Dashboard (Overview)", "http://localhost:4200/admin/dashboard", "Administrative hub for high-level site statistics.", screenshots['admin_dashboard'])
    doc.add_page_break()
    
    add_image_section(doc, "3.2 Admin - Blog Management", "http://localhost:4200/admin/blogs", "Interface for administrators to manage all posts.", screenshots['blog_management'])
    add_image_section(doc, "3.3 Admin - User Management", "http://localhost:4200/admin/users", "Interface for administrators to manage users.", screenshots['user_management'])
    doc.add_page_break()
    
    # -------------------------------------------------------------------------
    # CONCLUSION (EXPANDED)
    # -------------------------------------------------------------------------
    p = doc.add_paragraph(); run = p.add_run("4. Conclusion"); run.bold = True; run.font.size = Pt(16)
    
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.add_run("The development of the Lumina | Blog CMS project has been a significant milestone in applying full-stack development principles. By integrating a dynamic Angular frontend with a robust Node.js backend, we have created a functional and user-friendly application. The project successfully demonstrates the ability to manage complex data flows and provide a polished user experience.")
    
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.add_run("Throughout this project journey, we successfully implemented core modules including user authentication, content management, and administrative oversight dashboards. The use of JSON-based storage allowed for efficient data handling and rapid development iterations. This project has provided invaluable hands-on experience in building end-to-end web applications, understanding architecture layers, and mastering the nuances of content lifecycles in a modern digital environment.")
    
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.add_run("In conclusion, Lumina serves as a robust foundation for scalable content management. The skills acquired during this process—ranging from component-based frontend design to RESTful API development—are essential for future professional endeavors in the field of Full Stack Development.")

    add_page_border(doc)
    doc.save("Lumina_Project_Documentation_Final.docx")
    print("Document successfully created: Lumina_Project_Documentation_Final.docx")

if __name__ == "__main__":
    paths = {
        'login': r'C:\Users\yashu\.gemini\antigravity\brain\6006bbbd-229f-43f6-9475-080c2ccfdeb3\login_1775385982504.png',
        'register': r'C:\Users\yashu\.gemini\antigravity\brain\6006bbbd-229f-43f6-9475-080c2ccfdeb3\register_1775385988926.png',
        'homepage': r'C:\Users\yashu\.gemini\antigravity\brain\6006bbbd-229f-43f6-9475-080c2ccfdeb3\homepage_1775386022239.png',
        'blog_view': r'C:\Users\yashu\.gemini\antigravity\brain\6006bbbd-229f-43f6-9475-080c2ccfdeb3\blog_view_1775386028342.png',
        'profile': r'C:\Users\yashu\.gemini\antigravity\brain\6006bbbd-229f-43f6-9475-080c2ccfdeb3\profile_1775386035945.png',
        'admin_dashboard': r'C:\Users\yashu\.gemini\antigravity\brain\6006bbbd-229f-43f6-9475-080c2ccfdeb3\admin_dashboard_1775386077034.png',
        'user_management': r'C:\Users\yashu\.gemini\antigravity\brain\6006bbbd-229f-43f6-9475-080c2ccfdeb3\user_management_1775386084784.png',
        'blog_management': r'C:\Users\yashu\.gemini\antigravity\brain\6006bbbd-229f-43f6-9475-080c2ccfdeb3\blog_management_1775386090713.png'
    }
    create_report(paths)
