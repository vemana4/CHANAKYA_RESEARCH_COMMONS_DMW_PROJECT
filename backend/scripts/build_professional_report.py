#!/usr/bin/env python3
"""
Professional University Report Builder for Chanakya Research Commons.
Uses Pandoc + python-docx for 100% schema-compliant OpenXML styling and LibreOffice for PDF export.
"""

import os
import re
import shutil
import subprocess
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

DOCS_DIR = "/Users/vemanahemanthbabu/Documents/datamining/docs"
MD_PATH = os.path.join(DOCS_DIR, "CHANAKYA_RESEARCH_COMMONS_DMW_PROJECT_REPORT.md")
OUT_DOCX = os.path.join(DOCS_DIR, "CHANAKYA_RESEARCH_COMMONS_DMW_PROJECT_REPORT.docx")
OUT_PDF = os.path.join(DOCS_DIR, "CHANAKYA_RESEARCH_COMMONS_DMW_PROJECT_REPORT.pdf")
ARTIFACT_MD = "/Users/vemanahemanthbabu/.gemini/antigravity/brain/eba890d7-7ec2-43d3-b804-30b492af201b/CHANAKYA_RESEARCH_COMMONS_DMW_PROJECT_REPORT.md"

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"

# Color Palette
COLOR_NAVY = RGBColor(0, 37, 97)       # #002561 Primary Institutional Navy
COLOR_SLATE = RGBColor(23, 43, 73)     # #172B49 Secondary Section Navy
COLOR_BODY = RGBColor(30, 41, 59)      # #1E293B Dark Slate for readable text
COLOR_MUTED = RGBColor(100, 116, 139)  # #64748B Muted Gray
COLOR_WHITE = RGBColor(255, 255, 255)  # White for table headers

HEX_NAVY = "002561"
HEX_BORDER = "CBD5E1"
HEX_ZEBRA = "F8FAFC"
HEX_CODE_BG = "F1F5F9"

def set_cell_background(cell, hex_color: str):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=140, right=140):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)

def set_table_borders(table):
    tblPr = table._tbl.tblPr
    borders = tblPr.find(f'{{{W_NS}}}tblBorders')
    if borders is not None:
        tblPr.remove(borders)
    new_borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="12" w:space="0" w:color="{HEX_NAVY}"/>'
        f'<w:bottom w:val="single" w:sz="12" w:space="0" w:color="{HEX_NAVY}"/>'
        f'<w:left w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER}"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{HEX_BORDER}"/>'
        f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        f'<w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(new_borders)

def get_table_column_widths(tbl_idx: int, headers: list, max_lens: list, total_width: int = 8666):
    if tbl_idx == 0:
        return [800, 2600, 2000], 5400
    if tbl_idx == 1:
        return [7466, 1200], total_width
    if tbl_idx in (2, 3):
        return [1500, 5966, 1200], total_width

    k = len(headers)
    min_widths = [max(850, len(h) * 115) for h in headers]
    if sum(min_widths) >= total_width:
        scale = total_width / sum(min_widths)
        widths = [int(w * scale) for w in min_widths]
        widths[-1] += (total_width - sum(widths))
        return widths, total_width

    remaining = total_width - sum(min_widths)
    extra_weights = [max(0, mlen - 15) ** 0.85 for mlen in max_lens]
    tot_extra = sum(extra_weights)
    if tot_extra > 0:
        extras = [int(remaining * (w / tot_extra)) for w in extra_weights]
        extras[-1] += (remaining - sum(extras))
    else:
        extras = [remaining // k] * k
        extras[-1] += (remaining - sum(extras))

    widths = [m + e for m, e in zip(min_widths, extras)]
    return widths, total_width

def add_page_number_to_run(run):
    fldChar1 = parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls('w'))
    instrText = parse_xml(r'<w:instrText %s xml:space="preserve"> PAGE </w:instrText>' % nsdecls('w'))
    fldChar2 = parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls('w'))
    fldChar3 = parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls('w'))
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    run._r.append(fldChar3)

def prepare_markdown(raw_md: str) -> str:
    md = raw_md
    # Strip HTML comments
    md = re.sub(r'<!--.*?-->', '', md, flags=re.DOTALL)
    # Remove HTML align div tags
    md = re.sub(r'<div align="center">', '', md)
    md = re.sub(r'</div>', '', md)
    md = re.sub(r'<br\s*/?>', '\n', md)

    # Chapters and front matter that get a clean page break before them
    page_break_headings = [
        "# Acknowledgement",
        "# Abstract",
        "# Table of Contents",
        "# Introduction",
        "# Problem Statement",
        "# Objectives",
        "# Existing System",
        "# Proposed System",
        "# System Requirements",
        "# Methodology and Design",
        "# System Architecture",
        "# Database Design",
        "# Data Warehouse Design",
        "# Data Collection and Integration",
        "# ETL/ELT Pipeline",
        "# Data Preprocessing and Transformation",
        "# Data Mining Techniques and Algorithms",
        "# Implementation",
        "# Results and Discussion",
        "# Testing and Validation",
        "# Conclusion",
        "# Future Enhancements",
        "# References",
        "# Appendices",
    ]

    PAGE_BREAK = '\n```{=openxml}\n<w:p><w:r><w:br w:type="page"/></w:r></w:p>\n```\n'
    for h in page_break_headings:
        pattern = rf'(\n{re.escape(h)}\s*\n)'
        md = re.sub(pattern, f'\n{PAGE_BREAK}\n{h}\n', md, count=1)

    # Remove horizontal rules '---' immediately preceding page breaks
    md = re.sub(r'\n---\s*\n(?=\s*```\{=openxml\})', '\n', md)
    return md

def style_document(docx_path: str):
    doc = docx.Document(docx_path)
    
    # 1. Page Setup: True A4 (210 x 297 mm), 1.25" Left binding margin, 1.0" Right/Top/Bottom
    section = doc.sections[0]
    section.page_width = Inches(8.27)   # 210 mm
    section.page_height = Inches(11.69) # 297 mm
    section.top_margin = Inches(1.0)
    section.bottom_margin = Inches(1.0)
    section.left_margin = Inches(1.25)  # Binding gutter
    section.right_margin = Inches(1.0)
    section.different_first_page_header_footer = True

    # 2. Setup Running Header (Pages 2+)
    header = section.header
    p_head = header.paragraphs[0]
    p_head.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_head.paragraph_format.space_after = Pt(8)
    r_head = p_head.add_run("Chanakya Research Commons – DMW Project Report (2026–2027)")
    r_head.font.name = "Times New Roman"
    r_head.font.size = Pt(8.5)
    r_head.font.italic = True
    r_head.font.color.rgb = COLOR_MUTED

    # Header bottom rule
    pBdr = parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="4" w:space="4" w:color="{HEX_BORDER}"/></w:pBdr>')
    p_head._p.get_or_add_pPr().append(pBdr)

    # 3. Setup Running Footer (Pages 2+)
    footer = section.footer
    p_foot = footer.paragraphs[0]
    p_foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_foot.paragraph_format.space_before = Pt(8)

    # Footer top rule
    pBdr_f = parse_xml(f'<w:pBdr {nsdecls("w")}><w:top w:val="single" w:sz="4" w:space="4" w:color="{HEX_BORDER}"/></w:pBdr>')
    p_foot._p.get_or_add_pPr().append(pBdr_f)

    r_foot1 = p_foot.add_run("Department of Computer Science & Engineering, Chanakya University   |   Page ")
    r_foot1.font.name = "Times New Roman"
    r_foot1.font.size = Pt(9)
    r_foot1.font.color.rgb = COLOR_MUTED

    r_foot_pg = p_foot.add_run()
    r_foot_pg.font.name = "Times New Roman"
    r_foot_pg.font.size = Pt(9)
    r_foot_pg.font.bold = True
    r_foot_pg.font.color.rgb = COLOR_NAVY
    add_page_number_to_run(r_foot_pg)

    # 4. Polish Styles across Document
    is_cover_page = True
    for p in doc.paragraphs:
        txt = p.text.strip()

        # Detect transition from cover page to body
        if "Acknowledgement" in txt and p.style.name.startswith("Heading"):
            is_cover_page = False

        if is_cover_page:
            # Center title page text and format titles beautifully to fit exactly on Page 1
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.line_spacing = 1.15

            if "CHANAKYA UNIVERSITY" in txt:
                p.paragraph_format.space_before = Pt(12)
                p.paragraph_format.space_after = Pt(2)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(18)
                    r.font.bold = True
                    r.font.color.rgb = COLOR_NAVY
            elif "SCHOOL OF ENGINEERING" in txt or "DEPARTMENT OF COMPUTER SCIENCE" in txt:
                p.paragraph_format.space_before = Pt(2)
                p.paragraph_format.space_after = Pt(2)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(11.5)
                    r.font.bold = True
                    r.font.color.rgb = COLOR_SLATE
            elif "Chanakya University Global Campus" in txt:
                p.paragraph_format.space_before = Pt(1)
                p.paragraph_format.space_after = Pt(10)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(9.5)
                    r.font.italic = True
                    r.font.color.rgb = COLOR_MUTED
            elif "Chanakya Research Commons" in txt and len(txt) < 150:
                p.paragraph_format.space_before = Pt(10)
                p.paragraph_format.space_after = Pt(10)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(18)
                    r.font.bold = True
                    r.font.color.rgb = COLOR_NAVY
            elif "A MINI-PROJECT REPORT" in txt:
                p.paragraph_format.space_before = Pt(10)
                p.paragraph_format.space_after = Pt(4)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(11)
                    r.font.bold = True
                    r.font.color.rgb = COLOR_BODY
            elif "Submitted in partial fulfillment" in txt:
                p.paragraph_format.space_before = Pt(6)
                p.paragraph_format.space_after = Pt(2)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(10)
                    r.font.italic = True
                    r.font.color.rgb = COLOR_MUTED
            elif "BACHELOR OF TECHNOLOGY" in txt:
                p.paragraph_format.space_before = Pt(2)
                p.paragraph_format.space_after = Pt(6)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(11)
                    r.font.bold = True
                    r.font.color.rgb = COLOR_SLATE
            elif "Course:" in txt or "Academic Year:" in txt:
                p.paragraph_format.space_before = Pt(2)
                p.paragraph_format.space_after = Pt(4)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(10)
                    r.font.color.rgb = COLOR_BODY
            elif "Submitted By:" in txt:
                p.paragraph_format.space_before = Pt(8)
                p.paragraph_format.space_after = Pt(4)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(10.5)
                    r.font.bold = True
                    r.font.color.rgb = COLOR_SLATE
            elif "Under the Guidance of:" in txt:
                p.paragraph_format.space_before = Pt(6)
                p.paragraph_format.space_after = Pt(2)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(10.5)
                    r.font.bold = True
                    r.font.color.rgb = COLOR_SLATE
            elif "Date of Submission:" in txt:
                p.paragraph_format.space_before = Pt(8)
                p.paragraph_format.space_after = Pt(0)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(10)
                    r.font.bold = True
                    r.font.color.rgb = COLOR_BODY
            else:
                p.paragraph_format.space_before = Pt(1)
                p.paragraph_format.space_after = Pt(2)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    if r.font.size is None:
                        r.font.size = Pt(10)
            continue

        # Body Styles
        style_name = p.style.name

        if style_name == "Heading 1":
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(20)
            p.paragraph_format.space_after = Pt(8)
            p.paragraph_format.keep_with_next = True
            for r in p.runs:
                r.font.name = "Times New Roman"
                r.font.size = Pt(17)
                r.font.bold = True
                r.font.color.rgb = COLOR_NAVY

        elif style_name == "Heading 2":
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(16)
            p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.keep_with_next = True
            for r in p.runs:
                r.font.name = "Times New Roman"
                r.font.size = Pt(14)
                r.font.bold = True
                r.font.color.rgb = COLOR_NAVY

        elif style_name == "Heading 3":
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(12)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.keep_with_next = True
            for r in p.runs:
                r.font.name = "Times New Roman"
                r.font.size = Pt(12.5)
                r.font.bold = True
                r.font.color.rgb = COLOR_SLATE

        elif style_name == "Heading 4":
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(10)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.keep_with_next = True
            for r in p.runs:
                r.font.name = "Times New Roman"
                r.font.size = Pt(12)
                r.font.bold = True
                r.font.italic = True
                r.font.color.rgb = COLOR_SLATE

        elif style_name in ("SourceCode", "Verbatim"):
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.line_spacing = 1.15
            for r in p.runs:
                r.font.name = "Consolas"
                r.font.size = Pt(9.5)
                r.font.color.rgb = RGBColor(15, 23, 42)

        elif style_name == "BlockQuote":
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.left_indent = Inches(0.4)
            p.paragraph_format.right_indent = Inches(0.4)
            for r in p.runs:
                r.font.name = "Times New Roman"
                r.font.size = Pt(11)
                r.font.italic = True
                r.font.color.rgb = COLOR_SLATE

        else:
            # Standard Body Paragraphs
            # Check if this paragraph contains an image or figure caption
            has_drawing = any(p._p.iter(qn("w:drawing")))
            is_caption = txt.startswith("Figure ") or txt.startswith("Table ") or "Figure" in txt[:12]

            if has_drawing:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p.paragraph_format.space_before = Pt(14)
                p.paragraph_format.space_after = Pt(4)
                p.paragraph_format.keep_with_next = True
            elif is_caption:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p.paragraph_format.space_before = Pt(4)
                p.paragraph_format.space_after = Pt(16)
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    r.font.size = Pt(10)
                    r.font.italic = True
                    r.font.color.rgb = RGBColor(51, 65, 85)
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
                p.paragraph_format.space_before = Pt(0)
                p.paragraph_format.space_after = Pt(6)
                p.paragraph_format.line_spacing = 1.5
                for r in p.runs:
                    r.font.name = "Times New Roman"
                    if r.font.size is None:
                        r.font.size = Pt(12)
                    if r.font.color.rgb is None:
                        r.font.color.rgb = COLOR_BODY

    # 5. Format All Tables with World-Class Academic Polish & Proportional Widths
    for tbl_idx, table in enumerate(doc.tables):
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_table_borders(table)

        # Compute column widths
        headers = [c.text.strip().replace('\n', ' ') for c in table.rows[0].cells] if len(table.rows) > 0 else []
        max_lens = [max(len(row.cells[c].text.strip()) for row in table.rows) for c in range(len(headers))] if len(table.rows) > 0 else []
        col_widths, total_tbl_width = get_table_column_widths(tbl_idx, headers, max_lens)

        # Set table width & grid columns
        tblPr = table._tbl.tblPr
        tblW = tblPr.find(f'{{{W_NS}}}tblW')
        if tblW is not None:
            tblPr.remove(tblW)
        tblPr.append(parse_xml(f'<w:tblW {nsdecls("w")} w:w="{total_tbl_width}" w:type="dxa"/>'))

        tblGrid = table._tbl.find(f'{{{W_NS}}}tblGrid')
        if tblGrid is not None:
            table._tbl.remove(tblGrid)
        new_grid = parse_xml(f'<w:tblGrid {nsdecls("w")}>' + ''.join(f'<w:gridCol w:w="{w}"/>' for w in col_widths) + '</w:tblGrid>')
        table._tbl.insert(table._tbl.index(tblPr) + 1, new_grid)

        # Identify which columns should be centered (numbers, metrics, short statuses)
        centered_cols = set()
        for c_idx, h in enumerate(headers):
            h_low = h.lower()
            if any(w in h_low for w in ['page', 's. no', 'rows', 'min latency', 'mean', 'z-score', 'growth', 'range', 'status', 'current', 'baseline', 'completeness', 'non-null']):
                centered_cols.add(c_idx)
            elif max_lens[c_idx] <= 12 and c_idx != 0:
                centered_cols.add(c_idx)

        # Iterate rows
        for r_idx, row in enumerate(table.rows):
            trPr = row._tr.get_or_add_trPr()
            # Prevent row split across pages
            trPr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
            
            # Header row setup
            if r_idx == 0:
                trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))

            for c_idx, cell in enumerate(row.cells):
                w_val = col_widths[c_idx] if c_idx < len(col_widths) else col_widths[-1]
                tcPr = cell._tc.get_or_add_tcPr()
                tcW = tcPr.find(f'{{{W_NS}}}tcW')
                if tcW is not None:
                    tcPr.remove(tcW)
                tcPr.append(parse_xml(f'<w:tcW {nsdecls("w")} w:w="{w_val}" w:type="dxa"/>'))

                if tbl_idx == 0:
                    set_cell_margins(cell, top=60, bottom=60, left=90, right=90)
                else:
                    set_cell_margins(cell, top=80, bottom=80, left=110, right=110)
                cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

                # Alignment determination
                should_center = (c_idx in centered_cols) or (tbl_idx == 0 and c_idx in (0, 2))

                if r_idx == 0:
                    set_cell_background(cell, HEX_NAVY)
                    for p in cell.paragraphs:
                        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if should_center else WD_ALIGN_PARAGRAPH.LEFT
                        p.paragraph_format.space_before = Pt(2)
                        p.paragraph_format.space_after = Pt(2)
                        p.paragraph_format.line_spacing = 1.0
                        for r in p.runs:
                            r.font.name = "Times New Roman"
                            r.font.size = Pt(9.5)
                            r.font.bold = True
                            r.font.color.rgb = COLOR_WHITE
                else:
                    if r_idx % 2 == 1:
                        set_cell_background(cell, HEX_ZEBRA)
                    else:
                        set_cell_background(cell, "FFFFFF")

                    for p in cell.paragraphs:
                        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if should_center else WD_ALIGN_PARAGRAPH.LEFT
                        p.paragraph_format.space_before = Pt(2)
                        p.paragraph_format.space_after = Pt(2)
                        p.paragraph_format.line_spacing = 1.15
                        for r in p.runs:
                            r.font.name = "Times New Roman"
                            r.font.size = Pt(9.5)
                            r.font.color.rgb = COLOR_BODY

    doc.save(docx_path)
    print("Document styled and saved to:", docx_path)

def main():
    print("Reading markdown report...")
    with open(MD_PATH, "r", encoding="utf-8") as f:
        raw_md = f.read()

    print("Pre-processing Markdown chapters and breaks...")
    prepared_md = prepare_markdown(raw_md)
    tmp_md = os.path.join(DOCS_DIR, "_build_report_tmp.md")
    with open(tmp_md, "w", encoding="utf-8") as f:
        f.write(prepared_md)

    print("Compiling via Pandoc...")
    subprocess.run([
        "/opt/anaconda3/bin/pandoc", tmp_md,
        "-f", "markdown+raw_attribute+tex_math_dollars+pipe_tables",
        "-t", "docx",
        "-o", OUT_DOCX
    ], cwd="/Users/vemanahemanthbabu/Documents/datamining", check=True)
    os.remove(tmp_md)

    print("Applying Academic Typography & Styling via python-docx...")
    style_document(OUT_DOCX)

    print("Converting to PDF via headless LibreOffice...")
    subprocess.run([
        "/opt/homebrew/bin/soffice",
        "--headless",
        "--convert-to", "pdf",
        OUT_DOCX,
        "--outdir", DOCS_DIR
    ], check=True)

    # Sync to artifact
    shutil.copy(MD_PATH, ARTIFACT_MD)
    print("\nSUCCESS! Academic Report Rebuilt Cleanly:")
    print(f" • Word DOCX: {OUT_DOCX} ({os.path.getsize(OUT_DOCX):,} bytes)")
    print(f" • PDF Export: {OUT_PDF} ({os.path.getsize(OUT_PDF):,} bytes)")

if __name__ == "__main__":
    main()
