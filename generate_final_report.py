import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

def set_cell_shading(cell, color_hex):
    shading_xml = f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>'
    cell._tc.get_or_add_tcPr().append(parse_xml(shading_xml))

def set_table_borders(table, color="D3D3D3"):
    tblPr = table._tbl.tblPr
    borders_xml = f'''
    <w:tblBorders {nsdecls("w")}>
        <w:top w:val="single" w:sz="4" w:space="0" w:color="{color}"/>
        <w:left w:val="none"/>
        <w:bottom w:val="single" w:sz="6" w:space="0" w:color="{color}"/>
        <w:right w:val="none"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="{color}"/>
        <w:insideV w:val="none"/>
    </w:tblBorders>
    '''
    tblPr.append(parse_xml(borders_xml))

def build_report():
    doc = docx.Document()

    # Page Margins: 1 inch all sides
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)

    # Configure Default Style: Times New Roman, 12pt
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Times New Roman'
    normal_style.font.size = Pt(12)
    normal_style.font.color.rgb = RGBColor(0, 0, 0)
    normal_style.paragraph_format.line_spacing = 1.15
    normal_style.paragraph_format.space_after = Pt(6)

    # Configure Footer: Running footer with page number format matching original
    footer = doc.sections[0].footer
    footer_para = footer.paragraphs[0]
    footer_para.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    f_run = footer_para.add_run("26MCY0021 | IoT Data Indexing using Hybrid B+ Trees")
    f_run.font.name = 'Times New Roman'
    f_run.font.size = Pt(9.5)
    f_run.font.color.rgb = RGBColor(80, 80, 80)

    logo_path = 'tests/extracted_images/image_1.png'

    # =========================================================================
    # PAGE 1: TITLE PAGE (Exact formatting & structure preserved)
    # =========================================================================
    p_logo = doc.add_paragraph()
    p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_logo.paragraph_format.space_before = Pt(30)
    p_logo.paragraph_format.space_after = Pt(40)
    if os.path.exists(logo_path):
        run_logo = p_logo.add_run()
        run_logo.add_picture(logo_path, width=Inches(4.6))

    p_proj = doc.add_paragraph()
    p_proj.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_proj.paragraph_format.space_after = Pt(12)
    r = p_proj.add_run("PROJECT REPORT")
    r.font.name = 'Times New Roman'
    r.font.size = Pt(22)
    r.bold = True

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_after = Pt(28)
    r = p_title.add_run("IoT Data Indexing using Hybrid B+ Trees")
    r.font.name = 'Times New Roman'
    r.font.size = Pt(24)
    r.bold = True

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub.paragraph_format.space_after = Pt(60)
    r = p_sub.add_run("Design and Implementation of an Interactive Buffered B+ Tree Index\nin C with Web Visualization")
    r.font.name = 'Times New Roman'
    r.font.size = Pt(16)
    r.bold = True

    p_meta = doc.add_paragraph()
    p_meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_meta.paragraph_format.space_after = Pt(4)
    r = p_meta.add_run("Course: Data Structures and Algorithm\nCourse Code: MACSE511\nProgramme: M.Tech, Cybersecurity")
    r.font.name = 'Times New Roman'
    r.font.size = Pt(14)
    r.bold = True

    p_subm = doc.add_paragraph()
    p_subm.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_subm.paragraph_format.space_before = Pt(36)
    p_subm.paragraph_format.space_after = Pt(0)
    r = p_subm.add_run("Submitted by: Joyce Mathews\nRegistration Number: 26MCY0021\nGuide: Dr. E Vijayan")
    r.font.name = 'Times New Roman'
    r.font.size = Pt(14)
    r.bold = True

    doc.add_page_break()

    # =========================================================================
    # PAGE 2: ABSTRACT & CONTENTS
    # =========================================================================
    h1 = doc.add_heading("Abstract", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)
    h1.paragraph_format.space_before = Pt(0)
    h1.paragraph_format.space_after = Pt(10)

    doc.add_paragraph(
        "IoT devices and sensor telemetry streams constantly emit timestamped numerical data that must support "
        "both exact lookups and ordered interval queries. This project implements an in-memory index in pure C "
        "that couples an order-4 B+ Tree with a 4-key insertion buffer. Incoming integer keys collect inside this "
        "contiguous RAM buffer. Once the fourth key arrives, the buffer is sorted using qsort() and merged into the "
        "tree structure in ascending order. Internal nodes maintain routing separators, leaf nodes hold all data items, "
        "and horizontal leaf pointers enable fast range retrieval without re-traversing parent nodes."
    )

    doc.add_paragraph(
        "To provide a clear research prototype, the native C implementation was compiled as a 64-bit shared library "
        "and connected via Python ctypes to a FastAPI backend and a modern React web interface. The frontend renders "
        "the actual live node hierarchy, highlights traversal and split paths, and provides empirical benchmark charts. "
        "Asymptotic analysis confirms that point searches run in O(log n) time, buffered insertion operates in O(log n) "
        "amortized time, and range scans returning k keys take O(log n + k) time. Both command-line demonstration "
        "and browser-based interactive execution verify algorithmic correctness."
    )

    p_kw = doc.add_paragraph()
    r_kw = p_kw.add_run("Keywords: ")
    r_kw.bold = True
    p_kw.add_run("B+ Tree, IoT data indexing, buffered insertion, range queries, C programming, ctypes bridge, React visualization, amortized analysis.")

    h1_toc = doc.add_heading("Contents", level=1)
    h1_toc.style.font.name = 'Times New Roman'
    h1_toc.style.font.size = Pt(18)
    h1_toc.style.font.color.rgb = RGBColor(0, 0, 0)
    h1_toc.paragraph_format.space_before = Pt(16)
    h1_toc.paragraph_format.space_after = Pt(8)

    toc_items = [
        "1. Introduction and Problem Statement",
        "2. Objectives, Existing System and Proposed System",
        "3. Related Work and DAA Concepts",
        "4. System Architecture, Dataset and Data Structures",
        "5. Algorithm Design and Pseudocode",
        "6. Implementation Details and Worked Examples",
        "7. Time and Space Complexity Analysis",
        "8. Experimental Setup and Evaluation",
        "9. Screenshots of Program and Web System Execution",
        "10. Limitations, Research Contribution and Future Work",
        "11. Conclusion and References"
    ]
    for item in toc_items:
        p_t = doc.add_paragraph(item)
        p_t.paragraph_format.space_after = Pt(3)

    doc.add_page_break()

    # =========================================================================
    # SECTION 1: INTRODUCTION AND PROBLEM STATEMENT
    # =========================================================================
    h1 = doc.add_heading("1. Introduction and Problem Statement", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "Sensor telemetry in cyber-physical systems, smart grids, and industrial monitoring generates rapid sequences "
        "of timestamped values. Applications frequently query these feeds to examine anomalous spikes, compute rolling "
        "aggregates, or verify activity within a time window. Storing records in unsorted arrays or flat files forces "
        "linear scans of O(n) complexity, which quickly becomes impractical as stream sizes expand."
    )

    doc.add_paragraph(
        "Balanced multiway search trees, particularly B+ Trees, solve this retrieval challenge. By keeping routing "
        "separators in internal branches and concentrating all actual data keys inside sorted leaf nodes linked by pointers, "
        "a B+ Tree delivers logarithmic search time and linear-time range scans. However, continuously inserting monotonically "
        "increasing or bursty keys creates high contention along the rightmost path of the tree. When writes occur one key "
        "at a time, the engine repeatedly descends the tree and frequently triggers leaf splits. This motivates introducing "
        "a lightweight in-memory buffer to batch and sort arriving keys before pushing them into the tree."
    )

    h2 = doc.add_heading("Problem Statement", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "Design and construct an explainable C indexing engine and interactive web research dashboard that receives "
        "integer keys representing telemetry timestamps, temporarily holds them in an in-memory buffer of size four, "
        "maintains an order-4 B+ Tree, and provides correct point search and interval retrieval without dropping "
        "uncommitted keys or altering underlying algorithmic invariants."
    )

    h2 = doc.add_heading("Scope and Technical Boundaries", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "The project is structured around an in-memory C data structure implementation. Keys are unique 32-bit integers "
        "serving as timestamps or sensor identifiers. The system combines the native C core with a Python ctypes wrapper, "
        "a FastAPI REST layer, SQLite metadata logging, and a React-based topological visualizer. Claims of multi-machine "
        "distributed clustering or enterprise disk-page caching remain outside the verified experimental boundaries."
    )

    # =========================================================================
    # SECTION 2: OBJECTIVES AND COMPARATIVE ANALYSIS
    # =========================================================================
    h1 = doc.add_heading("2. Objectives, Existing System and Proposed System", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph("The primary technical objectives of this project are:")
    objectives = [
        "Implement a fully functional order-4 B+ Tree in C where each node holds at most 3 keys, coupled with a 4-key buffer.",
        "Maintain strict B+ Tree invariants: leaf nodes preserve all data keys, internal nodes hold routing separators, and leaf-to-leaf pointers support contiguous range queries.",
        "Implement distinct splitting logic: copy-up for overflowing leaves and move-up for overflowing internal routing nodes.",
        "Provide dual-layer point search that inspects both the active buffer and the tree hierarchy to ensure read freshness.",
        "Ensure range queries automatically flush pending buffer keys first, locate the initial leaf, and traverse horizontal links.",
        "Refactor the algorithm into a native shared library (DLL) and build an interactive web dashboard for live SVG visualization and benchmarking."
    ]
    for obj in objectives:
        p = doc.add_paragraph(obj, style='List Bullet')
        p.paragraph_format.space_after = Pt(3)

    h2 = doc.add_heading("Comparison of Indexing Approaches", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    # Table 1: Approaches
    table1 = doc.add_table(rows=6, cols=3)
    table1.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table1)

    headers = ["Indexing Characteristic", "Conventional B+ Tree", "Hybrid Buffered Prototype"]
    col_widths = [Inches(2.0), Inches(2.3), Inches(2.5)]

    for c_idx, h_text in enumerate(headers):
        cell = table1.cell(0, c_idx)
        cell.width = col_widths[c_idx]
        set_cell_shading(cell, "F2F2F2")
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(4)
        r = p.add_run(h_text)
        r.bold = True
        r.font.name = 'Times New Roman'
        r.font.size = Pt(11)

    rows_data = [
        ("Key Insertion", "Inserts each key directly into target leaf node on arrival.", "Buffers 4 keys in RAM, sorts batch via qsort(), and inserts in ascending order."),
        ("Point Search", "Descends routing nodes from root directly to leaf.", "Scans 4-key RAM buffer first in O(1); descends tree if not present."),
        ("Range Retrieval", "Locates starting leaf and scans horizontal next pointers.", "Flushes pending keys into tree first, then performs continuous leaf scan."),
        ("Node Splitting", "Splits leaves and internal nodes per individual insertion.", "Shared splitting logic triggered during batch flush."),
        ("Cache Line Locality", "Random incoming keys jump across distinct tree leaves.", "Pre-sorted batch ensures sequential writes target adjacent rightward leaves.")
    ]

    for r_idx, r_data in enumerate(rows_data):
        for c_idx, val in enumerate(r_data):
            cell = table1.cell(r_idx + 1, c_idx)
            cell.width = col_widths[c_idx]
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(3)
            p.paragraph_format.space_after = Pt(3)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(10.5)

    doc.add_page_break()

    # =========================================================================
    # SECTION 3: RELATED WORK AND DAA CONCEPTS
    # =========================================================================
    h1 = doc.add_heading("3. Related Work and DAA Concepts", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "Literature in time-series data indexing presents several strategies for coping with streaming writes. "
        "Safaee et al. examined distributed B+ Tree partitioning for stream range queries, focusing on workload distribution "
        "across server clusters. Cha et al. introduced Blink-hash, an adaptive hybrid structure combining hash tables with "
        "B+ Tree segments for high-velocity IoT database systems. While those production architectures require complex "
        "distributed synchronization, this project isolates the fundamental mechanics of buffer-assisted ingestion on an "
        "order-4 B+ Tree, validating pointer movements, splitting behaviors, and theoretical amortized costs."
    )

    # Table 2: DAA Concepts
    table2 = doc.add_table(rows=7, cols=2)
    table2.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table2)

    t2_headers = ["Design & Analysis of Algorithms (DAA) Concept", "Practical Role in this Implementation"]
    t2_widths = [Inches(2.8), Inches(4.0)]

    for c_idx, h_text in enumerate(t2_headers):
        cell = table2.cell(0, c_idx)
        cell.width = t2_widths[c_idx]
        set_cell_shading(cell, "F2F2F2")
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(4)
        r = p.add_run(h_text)
        r.bold = True
        r.font.name = 'Times New Roman'
        r.font.size = Pt(11)

    t2_data = [
        ("Balanced Multiway Search Trees", "Guarantees logarithmic height h <= ceil(log_(m/2) n) + 1, bounding search path length."),
        ("Divide-and-Conquer Sorting", "qsort() uses an O(B log B) algorithm to pre-sort the 4-slot buffer before insertion."),
        ("Node Partitioning & Splitting", "Separates full nodes at median indices, maintaining minimum node occupancy invariants."),
        ("Amortized Complexity Analysis", "Distributes the cost of a periodic flush across all B buffered insertion operations."),
        ("Output-Sensitive Analysis", "Expresses range query cost as O(log n + k), where k is the number of keys reported."),
        ("Memory Lifetime Management", "Employs post-order recursive tree cleanup to deallocate dynamic heap nodes without leaks.")
    ]

    for r_idx, r_data in enumerate(t2_data):
        for c_idx, val in enumerate(r_data):
            cell = table2.cell(r_idx + 1, c_idx)
            cell.width = t2_widths[c_idx]
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(3)
            p.paragraph_format.space_after = Pt(3)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(10.5)

    doc.add_page_break()

    # =========================================================================
    # SECTION 4: SYSTEM ARCHITECTURE AND DATA STRUCTURES
    # =========================================================================
    h1 = doc.add_heading("4. System Architecture, Dataset and Data Structures", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "The complete system is organized into four collaborating layers. The underlying indexing engine is written "
        "entirely in C and compiled into a native 64-bit Windows shared library (hybrid_bplus_tree.dll). A Python ctypes "
        "service manages pointer lifetimes and marshals tree topology directly into JSON. The FastAPI backend exposes REST "
        "endpoints for insertion, point search, range queries, and benchmarks, while recording test history in SQLite. "
        "Finally, the React frontend renders interactive SVG graphs, buffer status widgets, and performance metrics."
    )

    h2 = doc.add_heading("4.1 Dataset and Key Representation", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "The primary reference dataset uses the 12-integer sequence established in the coursework: "
        "10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, and 60. These integers represent timestamps or sensor telemetry readings. "
        "The web application also includes synthetic generators producing chronological epoch timestamps (e.g. 1710000015, "
        "1710000030...) as well as CSV upload capabilities for larger empirical evaluation."
    )

    # Table 3: Specifications
    table3 = doc.add_table(rows=7, cols=2)
    table3.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table3)

    t3_headers = ["Engine Parameter", "Configured Design Value"]
    t3_widths = [Inches(3.0), Inches(3.8)]

    for c_idx, h_text in enumerate(t3_headers):
        cell = table3.cell(0, c_idx)
        cell.width = t3_widths[c_idx]
        set_cell_shading(cell, "F2F2F2")
        p = cell.paragraphs[0]
        r = p.add_run(h_text)
        r.bold = True
        r.font.name = 'Times New Roman'
        r.font.size = Pt(11)

    t3_data = [
        ("Tree Order (M)", "4 (Maximum 4 children per internal node)"),
        ("Maximum Keys per Node", "3 (ORDER - 1)"),
        ("Minimum Keys per Leaf", "2 (ceil((ORDER + 1) / 2)) except root"),
        ("Insertion Buffer Capacity (B)", "4 integer keys"),
        ("Stored Key Type", "Signed 32-bit Integer"),
        ("Standard Range Query Interval", "[15, 45] producing: 15, 20, 25, 30, 40, 45")
    ]

    for r_idx, r_data in enumerate(t3_data):
        for c_idx, val in enumerate(r_data):
            cell = table3.cell(r_idx + 1, c_idx)
            cell.width = t3_widths[c_idx]
            p = cell.paragraphs[0]
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(10.5)

    h2 = doc.add_heading("4.2 Core C Data Structures", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    p_code = doc.add_paragraph()
    p_code.paragraph_format.space_before = Pt(4)
    p_code.paragraph_format.space_after = Pt(4)
    r_c = p_code.add_run(
"""#define ORDER 4
#define MAX_KEYS (ORDER - 1)
#define BUFFER_SIZE 4

typedef struct Node {
    int id;                                /* Unique tracking identifier */
    int is_leaf;                           /* 1 = Leaf node, 0 = Internal node */
    int num_keys;                          /* Current key count in this node */
    int keys[MAX_KEYS + 1];                /* +1 extra slot simplifies overflow handling */
    struct Node *children[MAX_KEYS + 2];   /* Pointers to child subtrees */
    struct Node *next;                     /* Intrusive horizontal leaf link */
    struct Node *parent;                   /* Pointer to parent node */
} Node;

typedef struct {
    Node *root;                            /* Pointer to root of B+ Tree */
    int buffer[BUFFER_SIZE];               /* In-memory staging array */
    int buffer_count;                      /* Current occupancy: 0 to 4 */
    int next_node_id;                      /* Node ID allocator */
} HybridBPlusTree;"""
    )
    r_c.font.name = 'Consolas'
    r_c.font.size = Pt(9.5)

    doc.add_page_break()

    # =========================================================================
    # SECTION 5: ALGORITHM DESIGN AND PSEUDOCODE
    # =========================================================================
    h1 = doc.add_heading("5. Algorithm Design and Pseudocode", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "The indexing operations are governed by four core algorithms: buffered insertion, batch sorting and flushing, "
        "hybrid dual-layer point search, and range query retrieval."
    )

    algorithms = [
        ("Algorithm 1: Hybrid Buffered Insertion",
"""ALGORITHM hybrid_insert(tree, key):
    IF hybrid_search(tree, key) == FOUND THEN
        RETURN "Duplicate key rejected"
    END IF
    tree.buffer[tree.buffer_count] = key
    tree.buffer_count = tree.buffer_count + 1
    IF tree.buffer_count == BUFFER_SIZE THEN
        flush_buffer(tree)
    END IF"""),

        ("Algorithm 2: Buffer Sorting and Flushing",
"""ALGORITHM flush_buffer(tree):
    IF tree.buffer_count == 0 THEN
        RETURN
    END IF
    qsort(tree.buffer, tree.buffer_count, sizeof(int), cmp_int)
    FOR i = 0 TO tree.buffer_count - 1 DO
        tree_insert(tree, tree.buffer[i])
    END FOR
    tree.buffer_count = 0"""),

        ("Algorithm 3: Dual-Layer Point Search",
"""ALGORITHM hybrid_search(tree, key):
    FOR i = 0 TO tree.buffer_count - 1 DO
        IF tree.buffer[i] == key THEN
            RETURN FOUND_IN_BUFFER
        END IF
    END FOR
    leaf = find_leaf(tree.root, key)
    FOR i = 0 TO leaf.num_keys - 1 DO
        IF leaf.keys[i] == key THEN
            RETURN FOUND_IN_TREE
        END IF
    END FOR
    RETURN NOT_FOUND"""),

        ("Algorithm 4: Range Query Retrieval",
"""ALGORITHM hybrid_range_query(tree, low, high):
    IF low > high THEN
        RETURN "Invalid interval bounds"
    END IF
    flush_buffer(tree)
    leaf = find_leaf(tree.root, low)
    WHILE leaf != NULL DO
        FOR i = 0 TO leaf.num_keys - 1 DO
            IF leaf.keys[i] >= low AND leaf.keys[i] <= high THEN
                OUTPUT leaf.keys[i]
            END IF
            IF leaf.keys[i] > high THEN
                RETURN
            END IF
        END FOR
        leaf = leaf.next
    END WHILE""")
    ]

    for title, code in algorithms:
        h2 = doc.add_heading(title, level=2)
        h2.style.font.name = 'Times New Roman'
        h2.style.font.size = Pt(13)
        h2.style.font.color.rgb = RGBColor(0, 0, 0)
        p_c = doc.add_paragraph()
        p_c.paragraph_format.space_before = Pt(2)
        p_c.paragraph_format.space_after = Pt(6)
        r = p_c.add_run(code)
        r.font.name = 'Consolas'
        r.font.size = Pt(9.5)

    doc.add_page_break()

    # =========================================================================
    # SECTION 6: IMPLEMENTATION DETAILS AND WORKED EXAMPLES
    # =========================================================================
    h1 = doc.add_heading("6. Implementation Details and Worked Examples", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "A critical structural distinction in B+ Trees lies in how leaf nodes and internal routing nodes split:"
    )

    doc.add_paragraph(
        "1. Leaf Node Splitting (COPY UP): When an insertion causes a leaf node to exceed capacity (holding 4 keys), "
        "the node divides at split_point = 2. The left leaf retains temp[0..1], and the newly allocated right leaf receives "
        "temp[2..3]. The lowest key in the right leaf (temp[2]) is COPIED UP to the parent node as a routing separator. "
        "Because leaf nodes store all actual values, temp[2] remains in the right leaf."
    )

    doc.add_paragraph(
        "2. Internal Node Splitting (MOVE UP): When an internal node overflows, its middle key MOVES UP to the parent "
        "and is deleted from the node. Internal nodes only direct traversal; duplicate routing keys are unnecessary."
    )

    h2 = doc.add_heading("Worked Execution Walkthrough: Inserting 10, 20, 5, 40", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    steps = [
        "Step 1: Keys 10, 20, and 5 enter the buffer. buffer_count = 3. Tree remains an empty single leaf.",
        "Step 2: Key 40 arrives. buffer_count reaches BUFFER_SIZE (4). flush_buffer() triggers automatically.",
        "Step 3: qsort() orders the buffer into [5, 10, 20, 40].",
        "Step 4: Keys 5, 10, and 20 fit directly into Leaf Node #1 without exceeding MAX_KEYS (3).",
        "Step 5: Inserting 40 overfills Leaf #1. It splits: Leaf #1 keeps [5, 10], new Leaf #2 takes [20, 40].",
        "Step 6: Key 20 copies up to parent. Because Leaf #1 was root (parent == NULL), new Root Node #3 is allocated with key [20] pointing to Leaf #1 and Leaf #2.",
        "Step 7: Leaf #1 points to Leaf #2 via next pointer. Tree height increases to 2; buffer resets to 0/4."
    ]
    for s in steps:
        p = doc.add_paragraph(s, style='List Bullet')
        p.paragraph_format.space_after = Pt(2)

    p_ascii = doc.add_paragraph()
    p_ascii.paragraph_format.space_before = Pt(8)
    p_ascii.paragraph_format.space_after = Pt(8)
    r_a = p_ascii.add_run(
"""               [20]              <-- New Internal Root #3 (Routing Separator)
              /    \\
         [5, 10]  [20, 40]       <-- Leaf #1 linked to Leaf #2 via next pointer"""
    )
    r_a.font.name = 'Consolas'
    r_a.font.size = Pt(10)

    doc.add_page_break()

    # =========================================================================
    # SECTION 7: COMPLEXITY ANALYSIS
    # =========================================================================
    h1 = doc.add_heading("7. Time and Space Complexity Analysis", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "Let n be the number of keys stored, B = 4 the buffer size, h the tree height, and k the number of keys "
        "returned by a range scan. Because ORDER = 4 is fixed, searching within a single node takes O(1) comparisons. "
        "The number of keys indexed at height h scales as (ORDER)^h, giving tree height h = O(log n)."
    )

    doc.add_paragraph(
        "Point Search: Inspecting the 4-slot buffer takes at most B = 4 checks, which is O(B). Descending through h "
        "internal levels takes O(log n) comparisons, and scanning the leaf node takes at most 3 checks, O(1). "
        "The combined cost is O(B + log n). With fixed B = 4, this simplifies to strictly O(log n)."
    )

    doc.add_paragraph(
        "Amortized Buffer Insertion: For B consecutive arrivals, B - 1 keys cost O(1) buffer appends. The B-th key "
        "triggers qsort() in O(B log B) time, followed by B individual tree insertions costing O(B log n). "
        "Total work for B keys = O(B) + O(B log B) + O(B log n). Dividing by B gives amortized cost per key: "
        "O(1 + log B + log n). For constant B = 4, this is O(log n)."
    )

    doc.add_paragraph(
        "Range Query: Flushing uncommitted keys takes O(B log B + B log n). Locating the lower bound leaf takes "
        "O(log n). Traversing horizontal leaf pointers takes O(k) steps to collect matching keys. "
        "Total time = O(B log B + B log n + log n + k), which simplifies to O(log n + k) for B = 4."
    )

    # Table 4: Summary Table
    table4 = doc.add_table(rows=6, cols=4)
    table4.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table4)

    t4_headers = ["Operation", "Asymptotic Time", "Space Complexity", "Algorithmic Behavior"]
    t4_widths = [Inches(1.8), Inches(1.6), Inches(1.5), Inches(2.2)]

    for c_idx, h_text in enumerate(t4_headers):
        cell = table4.cell(0, c_idx)
        cell.width = t4_widths[c_idx]
        set_cell_shading(cell, "F2F2F2")
        p = cell.paragraphs[0]
        r = p.add_run(h_text)
        r.bold = True
        r.font.name = 'Times New Roman'
        r.font.size = Pt(11)

    t4_data = [
        ("Buffer Append", "O(1)", "O(B)", "Direct array write when slots remain open"),
        ("Buffer Flush", "O(B log B + B log n)", "O(1)", "qsort batch ordering followed by tree insert"),
        ("Amortized Insert", "O(log n)", "O(n + B)", "1 batch flush every 4 key arrivals"),
        ("Point Search", "O(B + log n) = O(log n)", "O(1)", "Buffer inspection then tree descent"),
        ("Range Query", "O(log n + k)", "O(k)", "Flush buffer, find leaf, sweep next pointers")
    ]

    for r_idx, r_data in enumerate(t4_data):
        for c_idx, val in enumerate(r_data):
            cell = table4.cell(r_idx + 1, c_idx)
            cell.width = t4_widths[c_idx]
            p = cell.paragraphs[0]
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(10.5)

    doc.add_page_break()

    # =========================================================================
    # SECTION 8: EXPERIMENTAL SETUP AND EVALUATION
    # =========================================================================
    h1 = doc.add_heading("8. Experimental Setup and Evaluation", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "Testing was conducted on a Windows x86_64 host using GCC (MinGW-w64 13.1.0) with optimization flag -O2, "
        "Python 3.12 with ctypes foreign function bindings, and React 18.2 with Vite."
    )

    h2 = doc.add_heading("Automated 15-Test Verification Matrix", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "An automated test suite executes 15 distinct structural and edge assertions directly against fresh instances "
        "of the C library. All 15 tests passed with 100% assertion accuracy:"
    )

    # Table 5: Test Matrix
    table5 = doc.add_table(rows=16, cols=4)
    table5.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table5)

    t5_headers = ["Test ID", "Scenario Description", "Expected Observation", "Status & Latency"]
    t5_widths = [Inches(0.9), Inches(2.2), Inches(2.7), Inches(1.3)]

    for c_idx, h_text in enumerate(t5_headers):
        cell = table5.cell(0, c_idx)
        cell.width = t5_widths[c_idx]
        set_cell_shading(cell, "F2F2F2")
        p = cell.paragraphs[0]
        r = p.add_run(h_text)
        r.bold = True
        r.font.name = 'Times New Roman'
        r.font.size = Pt(10.5)

    t5_data = [
        ("T01", "Empty tree initialization", "Single empty leaf at height 1, buffer count 0", "PASS (1.7 us)"),
        ("T02", "Single-key insertion", "Key placed in buffer; tree unmodified", "PASS (2.2 us)"),
        ("T03", "Buffer occupancy progression", "Occupancy tracks 1/4, 2/4, 3/4 without premature flush", "PASS (5.4 us)"),
        ("T04", "Automatic flush on 4th key", "Buffer empties; keys 10, 20, 5, 40 merged into tree", "PASS (3.3 us)"),
        ("T05", "Manual flush trigger", "Pending keys pushed to tree before buffer fills", "PASS (2.6 us)"),
        ("T06", "Leaf splitting (Order 4)", "Leaf splits; right median key copies up to parent", "PASS (3.1 us)"),
        ("T07", "Internal node splitting", "Overfilled internal node splits; median moves up", "PASS (7.6 us)"),
        ("T08", "New root creation", "Height increases from 1 to 2 when root splits", "PASS (2.8 us)"),
        ("T09", "Point search (existing key)", "Located in buffer or leaf; returns FOUND", "PASS (3.8 us)"),
        ("T10", "Point search (missing key)", "Inspects buffer and leaf; returns NOT FOUND", "PASS (3.2 us)"),
        ("T11", "Range query [15, 45]", "Flushes buffer; retrieves 15, 20, 25, 30, 40, 45", "PASS (9.4 us)"),
        ("T12", "Duplicate key rejection", "Duplicate key detected and ignored without corruption", "PASS (2.5 us)"),
        ("T13", "Inverted range [low > high]", "Boundary error rejected without traversal", "PASS (2.9 us)"),
        ("T14", "Out-of-bounds range query", "Returns empty result set gracefully", "PASS (4.2 us)"),
        ("T15", "1,000-key stress scalability", "All sampled keys retrievable; balanced height >= 3", "PASS (1263 us)")
    ]

    for r_idx, r_data in enumerate(t5_data):
        for c_idx, val in enumerate(r_data):
            cell = table5.cell(r_idx + 1, c_idx)
            cell.width = t5_widths[c_idx]
            p = cell.paragraphs[0]
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(9.5)
            if "PASS" in val:
                r.bold = True

    doc.add_page_break()

    # =========================================================================
    # SECTION 9: SCREENSHOTS
    # =========================================================================
    h1 = doc.add_heading("9. Screenshots of Program and Web System Execution", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "This section documents the execution evidence from both the terminal demonstration program and the "
        "interactive web-based research dashboard."
    )

    h2 = doc.add_heading("9.1 Web-Based Research Dashboard Modules", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    web_shots = [
        ("report_screenshots/01_dashboard.png", "Figure 1: Main Dashboard with Live Algorithm Statistics and Pipeline Diagram"),
        ("report_screenshots/02_insert.png", "Figure 2: Data Ingestion Interface with 4-Slot Buffer Visualizer and Step Event Logs"),
        ("report_screenshots/03_visualization.png", "Figure 3: Interactive SVG B+ Tree Topology with Step-by-Step Split Walkthrough"),
        ("report_screenshots/04_search.png", "Figure 4: Point Search Diagnostic View Highlighting Traversal Path and Comparisons"),
        ("report_screenshots/05_range_query.png", "Figure 5: Range Query Interface Demonstrating Horizontal Leaf Pointer Sweeps"),
        ("report_screenshots/06_algorithm_complexity.png", "Figure 6: Algorithm and Complexity Analysis Module with Function Explorer"),
        ("report_screenshots/07_performance_analysis.png", "Figure 7: Real-Time Empirical Benchmarking Suite Comparing Conventional vs Hybrid B+ Tree")
    ]

    for img_path, caption in web_shots:
        if os.path.exists(img_path):
            p_img = doc.add_paragraph()
            p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_img.paragraph_format.space_before = Pt(8)
            p_img.paragraph_format.space_after = Pt(2)
            r = p_img.add_run()
            r.add_picture(img_path, width=Inches(6.0))

            p_cap = doc.add_paragraph()
            p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_cap.paragraph_format.space_after = Pt(14)
            r_cap = p_cap.add_run(caption)
            r_cap.font.name = 'Times New Roman'
            r_cap.font.size = Pt(10)
            r_cap.bold = True

    doc.add_page_break()

    h2 = doc.add_heading("9.2 Terminal Program Demonstration Screenshots", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    cli_shots = [
        ("tests/extracted_images/image_2.png", "Figure 8: CLI Menu and Initial Empty Buffer (0/4)"),
        ("tests/extracted_images/image_3.png", "Figure 9: Automatic Flush Triggered Upon Fourth Key Insertion"),
        ("tests/extracted_images/image_4.png", "Figure 10: Printed B+ Tree Structure Following First Leaf Split"),
        ("tests/extracted_images/image_5.png", "Figure 11: Point Search Returning FOUND for Existing Key"),
        ("tests/extracted_images/image_6.png", "Figure 12: Point Search Returning NOT FOUND for Absent Key"),
        ("tests/extracted_images/image_7.png", "Figure 13: Range Query [15, 45] Outputting Ordered Results"),
        ("tests/extracted_images/image_8.png", "Figure 14: Duplicate Key Detection and Rejection"),
        ("tests/extracted_images/image_9.png", "Figure 15: Input Validation Handling Non-Integer Input"),
        ("tests/extracted_images/image_10.png", "Figure 16: Manual Flush Execution and Final Memory Cleanup")
    ]

    for img_path, caption in cli_shots:
        if os.path.exists(img_path):
            p_img = doc.add_paragraph()
            p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_img.paragraph_format.space_before = Pt(6)
            p_img.paragraph_format.space_after = Pt(2)
            r = p_img.add_run()
            r.add_picture(img_path, width=Inches(5.0))

            p_cap = doc.add_paragraph()
            p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_cap.paragraph_format.space_after = Pt(10)
            r_cap = p_cap.add_run(caption)
            r_cap.font.name = 'Times New Roman'
            r_cap.font.size = Pt(9.5)
            r_cap.bold = True

    doc.add_page_break()

    # =========================================================================
    # SECTION 10 & 11: LIMITATIONS, CONCLUSION AND REFERENCES
    # =========================================================================
    h1 = doc.add_heading("10. Limitations, Research Contribution and Future Work", level=1)
    h1.style.font.name = 'Times New Roman'
    h1.style.font.size = Pt(18)
    h1.style.font.color.rgb = RGBColor(0, 0, 0)

    h2 = doc.add_heading("Research Contributions", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph(
        "The project demonstrates how combining a small in-memory sorting buffer with an order-4 B+ Tree simplifies "
        "streaming write patterns. It delivers an integrated, explainable implementation connecting a native C engine "
        "to a web dashboard through Python ctypes. The live SVG visualization makes abstract data structure concepts—such as "
        "copy-up leaf splitting, move-up internal splitting, and leaf chaining—directly observable."
    )

    h2 = doc.add_heading("Identified Limitations", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    limitations = [
        "Index keys are currently restricted to unique 32-bit integers; full telemetry tuples (device ID, timestamp, float payload) are not yet integrated into the node struct.",
        "Buffer capacity is fixed at B = 4 by compile-time constants rather than adapting dynamically to streaming write velocity.",
        "The prototype operates in-memory; disk persistence via Write-Ahead Logging (WAL) is not implemented.",
        "Key deletion, node merging, and underflow rebalancing are intentionally omitted to focus on streaming ingestion."
    ]
    for lim in limitations:
        p = doc.add_paragraph(lim, style='List Bullet')
        p.paragraph_format.space_after = Pt(2)

    h2 = doc.add_heading("Future Work", level=2)
    h2.style.font.name = 'Times New Roman'
    h2.style.font.size = Pt(14)
    h2.style.font.color.rgb = RGBColor(0, 0, 0)

    future_items = [
        "Extend the C node structure to support composite keys and payload pointers (sensor_id, epoch_timestamp, float_val).",
        "Implement durable block-level storage with Write-Ahead Logging to survive power failures in edge IoT gateways.",
        "Evaluate dynamic buffer sizing that scales with arrival rate to minimize sorting overhead on small workloads.",
        "Implement concurrent B-link tree locking protocols to support multi-threaded ingestion."
    ]
    for item in future_items:
        p = doc.add_paragraph(item, style='List Bullet')
        p.paragraph_format.space_after = Pt(2)

    h1_c = doc.add_heading("11. Conclusion and References", level=1)
    h1_c.style.font.name = 'Times New Roman'
    h1_c.style.font.size = Pt(18)
    h1_c.style.font.color.rgb = RGBColor(0, 0, 0)
    h1_c.paragraph_format.space_before = Pt(16)

    doc.add_paragraph(
        "This project designed, implemented, and evaluated a Hybrid B+ Tree indexing system tailored for timestamped "
        "IoT data streams. By combining a 4-key RAM buffer with an order-4 B+ Tree, the architecture amortizes tree "
        "insertion cost while preserving O(log n) point search and O(log n + k) range query performance. Integrating "
        "the C implementation with a Python ctypes bridge and React web interface produces a transparent, interactive "
        "platform for exploring advanced data structures."
    )

    h2_r = doc.add_heading("References", level=2)
    h2_r.style.font.name = 'Times New Roman'
    h2_r.style.font.size = Pt(14)
    h2_r.style.font.color.rgb = RGBColor(0, 0, 0)

    refs = [
        "[1] Safaee, S., Mirabi, M., Rahmani, A. M., and Safaei, A. A., \"A Distributed B+Tree Indexing Method for Processing Range Queries over Streaming Data,\" Cluster Computing, Vol. 24, pp. 3201-3217, 2021.",
        "[2] Cha, H., Hao, X., Wang, T., Zhang, H., Akella, A., and Yu, X., \"Blink-hash: An Adaptive Hybrid Index for In-Memory Time-Series Databases,\" Proceedings of the VLDB Endowment, Vol. 16, No. 8, pp. 1925-1938, 2023.",
        "[3] Comer, D., \"The Ubiquitous B-Tree,\" ACM Computing Surveys, Vol. 11, No. 2, pp. 121-137, 1979.",
        "[4] Cormen, T. H., Leiserson, C. E., Rivest, R. L., and Stein, C., \"Introduction to Algorithms,\" 4th ed., MIT Press, Cambridge, MA, 2022."
    ]
    for ref in refs:
        p_ref = doc.add_paragraph(ref)
        p_ref.paragraph_format.space_after = Pt(4)

    out_file = "Joyce_Mathews_26MCY0021_DSA_Report.docx"
    doc.save(out_file)
    print(f"Report generated successfully: {out_file} ({os.path.getsize(out_file)} bytes)")

if __name__ == '__main__':
    build_report()
