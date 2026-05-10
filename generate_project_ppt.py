from pathlib import Path
import zipfile
import shutil
import tempfile
from xml.etree import ElementTree as ET

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor

ROOT = Path(r"c:\Users\HP\Desktop\resume and job matching tools")
OUT = ROOT / "Resume_Job_Matching_Tools_Final_Year_Project.pptx"

TITLE_COLOR = RGBColor(15, 23, 42)
ACCENT = RGBColor(37, 99, 235)
ACCENT_2 = RGBColor(14, 165, 233)
TEXT = RGBColor(248, 250, 252)
DARK = RGBColor(30, 41, 59)
MUTED = RGBColor(100, 116, 139)

slides = [
    {
        "title": "AI Resume Builder & Job Matching Tools",
        "subtitle": "Final Year Project Presentation",
        "bullets": [
            "An AI-powered platform for resume building, job matching, and LinkedIn optimization",
            "Combines Django REST backend with React + Vite frontend",
            "Includes authentication, resume CRUD, AI tools, and profile optimization",
        ],
    },
    {
        "title": "Problem Statement",
        "bullets": [
            "Students and job seekers struggle to tailor resumes for different roles",
            "LinkedIn profiles often miss recruiter-friendly keywords and structure",
            "Manual job matching is slow, repetitive, and inconsistent",
        ],
    },
    {
        "title": "Proposed Solution",
        "bullets": [
            "Build one platform that generates and improves career content using AI",
            "Score resume-to-job fit and highlight missing skills",
            "Optimize LinkedIn headline, summary, skills, and full profile",
        ],
    },
    {
        "title": "Technology Stack",
        "bullets": [
            "Frontend: React 19, Vite, Tailwind CSS, Axios",
            "Backend: Django, Django REST Framework, SQLite",
            "AI Integration: OpenAI-compatible chat completions API",
            "Tools: python-pptx for report deck generation and structured content workflows",
        ],
    },
    {
        "title": "Core Features",
        "bullets": [
            "Resume builder with edit, export, duplicate, and version tracking",
            "AI resume improvement and bullet point enhancement",
            "Cover letter generation and live job matching",
            "LinkedIn headline, summary, skills, and profile review tools",
        ],
    },
    {
        "title": "Backend Architecture",
        "bullets": [
            "REST API endpoints for auth, resume CRUD, AI tools, and LinkedIn optimization",
            "Structured models for Resume, Experience, Skills, JobListing, and ResumeFeedback",
            "CSRF-safe authenticated requests and consistent JSON responses",
        ],
    },
    {
        "title": "Frontend Architecture",
        "bullets": [
            "Component-based UI with dedicated pages for each AI tool",
            "Shared API service layer for backend communication",
            "Responsive design with gradient branding and tab-based workflows",
        ],
    },
    {
        "title": "AI Workflow",
        "bullets": [
            "User enters resume, job description, or LinkedIn profile details",
            "Backend sends prompt to AI model and receives optimized content",
            "UI displays suggestions, scores, and actionable recommendations",
        ],
    },
    {
        "title": "Challenges Solved",
        "bullets": [
            "Fixed API key handling, request-shape mismatches, and quota error messaging",
            "Added safer backend input normalization and provider-aware OpenAI client setup",
            "Improved reliability across resume, job match, and LinkedIn endpoints",
        ],
    },
    {
        "title": "Future Scope",
        "bullets": [
            "Add PDF/DOCX import and export with richer formatting",
            "Add analytics dashboard for application tracking and success metrics",
            "Replace SQLite with PostgreSQL for production deployment",
        ],
    },
    {
        "title": "Conclusion",
        "bullets": [
            "This project demonstrates full-stack development, AI integration, and product thinking",
            "It is suitable for final-year submission and live demo presentation",
            "Thank you",
        ],
    },
]


def set_slide_background(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_top_bar(slide, width):
    shape = slide.shapes.add_shape(
        1, Inches(0), Inches(0), width, Inches(0.28)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = ACCENT
    shape.line.fill.background()


def add_footer(slide, prs, idx):
    left = Inches(0.45)
    top = prs.slide_height - Inches(0.45)
    width = prs.slide_width - Inches(0.9)
    tx = slide.shapes.add_textbox(left, top, width, Inches(0.25))
    p = tx.text_frame.paragraphs[0]
    p.text = f"Resume AI Project | Slide {idx}"
    p.font.size = Pt(11)
    p.font.color.rgb = MUTED
    p.alignment = PP_ALIGN.RIGHT


def add_transition_to_pptx(pptx_path):
    with tempfile.TemporaryDirectory() as tmpdir:
        tmpdir = Path(tmpdir)
        unzip_dir = tmpdir / "unzipped"
        unzip_dir.mkdir()
        with zipfile.ZipFile(pptx_path, 'r') as zf:
            zf.extractall(unzip_dir)

        ns = {
            'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
            'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
        }
        ET.register_namespace('p', ns['p'])
        ET.register_namespace('a', ns['a'])

        slide_files = sorted((unzip_dir / 'ppt' / 'slides').glob('slide*.xml'))
        for slide_file in slide_files:
            tree = ET.parse(slide_file)
            root = tree.getroot()
            transition = root.find('p:transition', ns)
            if transition is None:
                transition = ET.Element(f"{{{ns['p']}}}transition")
                transition.set('spd', 'fast')
                transition.set('advClick', '1')
                transition.set('advTm', '0')
                fade = ET.SubElement(transition, f"{{{ns['p']}}}fade")
                fade.set('thruBlk', '1')
                child = root.find('p:extLst', ns)
                if child is not None:
                    root.insert(list(root).index(child), transition)
                else:
                    root.append(transition)
                tree.write(slide_file, encoding='utf-8', xml_declaration=True)

        new_pptx = pptx_path.with_suffix('.tmp.pptx')
        with zipfile.ZipFile(new_pptx, 'w', zipfile.ZIP_DEFLATED) as zf:
            for file in unzip_dir.rglob('*'):
                if file.is_file():
                    zf.write(file, file.relative_to(unzip_dir).as_posix())
        shutil.move(new_pptx, pptx_path)


prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

# Title slide
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_slide_background(slide, DARK)
add_top_bar(slide, prs.slide_width)

box = slide.shapes.add_textbox(Inches(0.6), Inches(1.0), Inches(12.1), Inches(2.8))
frame = box.text_frame
frame.word_wrap = True
p = frame.paragraphs[0]
p.text = slides[0]["title"]
p.font.size = Pt(30)
p.font.bold = True
p.font.color.rgb = TEXT

p = frame.add_paragraph()
p.text = slides[0]["subtitle"]
p.font.size = Pt(18)
p.font.color.rgb = ACCENT_2

for bullet in slides[0]["bullets"]:
    p = frame.add_paragraph()
    p.text = bullet
    p.level = 0
    p.font.size = Pt(18)
    p.font.color.rgb = TEXT
    p.bullet = True

shape = slide.shapes.add_shape(1, Inches(8.7), Inches(4.8), Inches(4.0), Inches(1.4))
shape.fill.solid()
shape.fill.fore_color.rgb = ACCENT
shape.fill.transparency = 0.15
shape.line.color.rgb = ACCENT_2

inner = slide.shapes.add_textbox(Inches(9.0), Inches(5.0), Inches(3.5), Inches(1.0))
ft = inner.text_frame
p = ft.paragraphs[0]
p.text = "Final Year Project"
p.font.size = Pt(24)
p.font.bold = True
p.font.color.rgb = TEXT
p.alignment = PP_ALIGN.CENTER

# Content slides
for idx, data in enumerate(slides[1:], start=2):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_slide_background(slide, RGBColor(248, 250, 252))
    add_top_bar(slide, prs.slide_width)

    title = slide.shapes.add_textbox(Inches(0.65), Inches(0.55), Inches(12), Inches(0.7))
    p = title.text_frame.paragraphs[0]
    p.text = data["title"]
    p.font.size = Pt(26)
    p.font.bold = True
    p.font.color.rgb = TITLE_COLOR

    accent = slide.shapes.add_shape(1, Inches(0.65), Inches(1.18), Inches(1.6), Inches(0.12))
    accent.fill.solid()
    accent.fill.fore_color.rgb = ACCENT
    accent.line.fill.background()

    content = slide.shapes.add_textbox(Inches(0.9), Inches(1.55), Inches(11.7), Inches(5.2))
    tf = content.text_frame
    tf.word_wrap = True
    for i, bullet in enumerate(data["bullets"]):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = bullet
        p.level = 0
        p.font.size = Pt(20 if idx < 4 else 18)
        p.font.color.rgb = DARK
        p.space_after = Pt(10)
        p.bullet = True

    # Decorative panel for motion-like feel
    panel = slide.shapes.add_shape(1, Inches(10.6), Inches(5.75), Inches(2.0), Inches(0.7))
    panel.fill.solid()
    panel.fill.fore_color.rgb = ACCENT_2
    panel.fill.transparency = 0.1
    panel.line.fill.background()
    add_footer(slide, prs, idx)

prs.save(OUT)
add_transition_to_pptx(OUT)
print(OUT)
