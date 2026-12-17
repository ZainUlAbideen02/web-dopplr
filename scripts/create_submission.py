from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "submission"
OUT.mkdir(parents=True, exist_ok=True)

title = "DOPPLR"
subtitle = "Acoustic Gesture Recognition through Deep Learning"
team = [
    ("Muhammad Usman", "241373"),
    ("Azka Ateeq Abbasi", "241439"),
    ("M. Zain ul Abidien", "241475"),
]

doc = Document()
doc.core_properties.title = "DOPPLR Semester Project Report"
doc.core_properties.subject = "AI-powered full-stack acoustic gesture recognition"
heading = doc.add_heading(title, 0)
heading.alignment = WD_ALIGN_PARAGRAPH.CENTER
sub = doc.add_paragraph(subtitle)
sub.alignment = WD_ALIGN_PARAGRAPH.CENTER

doc.add_heading("Team", level=1)
table = doc.add_table(rows=1, cols=2)
table.rows[0].cells[0].text = "Member"
table.rows[0].cells[1].text = "Roll number"
for name, roll in team:
    cells = table.add_row().cells
    cells[0].text = name
    cells[1].text = roll

sections = [
    ("Abstract", "DOPPLR is a full-stack academic application that classifies saved acoustic spectrogram images into seven numeric gesture folders. It combines a Next.js interface, FastAPI authorization and inference, MongoDB Atlas storage, and an Express report service. The frozen custom CNN achieved 96.428571% accuracy on 364 held-out images: 351 correct predictions."),
    ("Problem and scope", "The system starts with a presegmented saved image. It does not claim live audio, webcam sensing or calibrated physical velocity. Numeric folders 0 through 6 remain the labels because physical gesture mappings were not independently verified."),
    ("Dataset", "The pinned ISAC-Gesture revision c55df38586e887ba409e1fa24868566710bce938 contains 1,820 real PNG images in this audited subset: 260 in each class. The original notebook's 50x projection factor was presentation-only and is not a real inventory count."),
    ("Split", "The recorded split used seed 335 and participant/repetition groups. It contained 1,183 training, 273 validation and 364 test images, with all seven classes in every partition. The test set came from known participants and repetitions, so it does not demonstrate generalization to new people or devices."),
    ("Preprocessing", "The RGB image is converted to 112 by 112 bilinear float32 values in 0–1. Features are R minus B contrast and luminance, followed by a 3 by 3 mean excluding padding, row-median subtraction, and outer 20-row column-median subtraction with scale factor 4."),
    ("Architecture", "A Custom CNN and two-channel EfficientNet-B0 were compared. The custom CNN was selected using validation macro F1 and exported once for CPU-compatible TorchScript inference."),
    ("Measured results", "Held-out accuracy was 96.428571%, macro precision 96.753187%, macro recall 96.428571%, macro F1 96.428624%, and macro one-vs-rest ROC-AUC 99.902261%. The confusion matrix had 351 correct and 13 incorrect predictions across 364 images."),
    ("Security", "FastAPI uses Argon2id password hashes, OAuth2 password login, 20-minute JWTs, role dependencies and owner filters. The restricted MongoDB Atlas user has database-scoped access. Express forwards bearer credentials and never has MongoDB or JWT signing secrets."),
    ("System architecture", "Next.js provides public and protected views. FastAPI owns identity, authorization, persistence and model inference. MongoDB Atlas stores users, logs, analyses, metrics and model metadata. Express generates authenticated CSV exports."),
    ("Testing", "Backend, frontend, reports and browser checks were used. The real trained bundle was checked for checksum and 1×7 output shape. Mobile layouts were checked at 360, 390, 768 and 1440 pixels."),
    ("Limitations", "The test partition uses repetitions from known participants. It does not prove unseen-participant, unseen-device or live-acoustic performance. Instructor approval is not asserted."),
    ("References", "ISAC-Gesture is the source dataset, licensed CC BY 4.0. PyTorch, Torchvision, FastAPI, Pydantic, PyMongo, Next.js, React, Tailwind CSS, Recharts, shadcn/ui and Express were used. Codex and Antigravity AI-assisted implementation was acknowledged."),
]

for title_text, body in sections:
    doc.add_heading(title_text, level=1)
    doc.add_paragraph(body)

doc.add_heading("Metric summary", level=1)
metric_table = doc.add_table(rows=1, cols=2)
metric_table.rows[0].cells[0].text = "Metric"
metric_table.rows[0].cells[1].text = "Value"
for label, value in [
    ("Accuracy", "96.428571%"),
    ("Macro precision", "96.753187%"),
    ("Macro recall", "96.428571%"),
    ("Macro F1", "96.428624%"),
    ("Macro one-vs-rest ROC-AUC", "99.902261%"),
]:
    cells = metric_table.add_row().cells
    cells[0].text = label
    cells[1].text = value

for screenshot in [
    OUT.parents[0] / "screenshots-phase6-metrics-desktop.png",
    OUT.parents[0] / "screenshots-phase6-dashboard-mobile.png",
    OUT.parents[0] / "screenshots-phase45-home-desktop.png",
]:
    if screenshot.exists():
        doc.add_picture(str(screenshot), width=Inches(6.2))

docx_path = OUT / "DOPPLR_Semester_Report.docx"
doc.save(docx_path)

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="CenterTitle", parent=styles["Title"], alignment=TA_CENTER, textColor=colors.HexColor("#0b1725")))
pdf = SimpleDocTemplate(str(OUT / "DOPPLR_Semester_Report.pdf"), pagesize=A4, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
story = [
    Paragraph("DOPPLR", styles["CenterTitle"]),
    Paragraph("Acoustic Gesture Recognition through Deep Learning", styles["CenterTitle"]),
    Spacer(1, 18),
]
for title_text, body in sections:
    story.append(Paragraph(title_text, styles["Heading1"]))
    story.append(Paragraph(body, styles["BodyText"]))
    story.append(Spacer(1, 8))
story.append(Paragraph("Team", styles["Heading1"]))
team_rows = [["Member", "Roll number"]] + [[name, roll] for name, roll in team]
team_table = Table(team_rows)
team_table.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#62f4d6")), ("GRID", (0, 0), (-1, -1), 0.5, colors.grey), ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
story.append(team_table)
story.append(Spacer(1, 12))
for screenshot in [
    OUT.parents[0] / "screenshots-phase6-metrics-desktop.png",
    OUT.parents[0] / "screenshots-phase6-dashboard-mobile.png",
    OUT.parents[0] / "screenshots-phase45-home-desktop.png",
]:
    if screenshot.exists():
        story.append(PageBreak())
        story.append(Image(str(screenshot), width=520, height=330))
pdf.build(story)

print(json.dumps({"docx": str(docx_path), "pdf": str(OUT / 'DOPPLR_Semester_Report.pdf')}) if False else "")
