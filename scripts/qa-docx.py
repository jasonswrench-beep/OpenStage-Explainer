from pathlib import Path
from docx import Document

root = Path(__file__).resolve().parents[1] / 'qa'
root.mkdir(exist_ok=True)
doc = Document()
doc.add_paragraph("Listen carefully as your partner speaks. Give them time to finish.")
doc.add_paragraph("Check what you heard by saying it in your own words.")
doc.save(root / 'script.docx')
