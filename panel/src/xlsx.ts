import { strToU8, zipSync } from 'fflate'

export type Cell = string | number
export interface Chart {
  title: string
  /** Data rows that are drawn, without the header and the total. */
  rows: number
  colors: string[]
}
export interface Sheet {
  name: string
  rows: Cell[][]
  chart?: Chart
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006'
const DOC = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const DRAW = 'http://schemas.openxmlformats.org/drawingml/2006'
const FORMAT = '#,##0.00;[Red]-#,##0.00'

// Control characters make Excel reject the whole file.
const esc = (v: string) =>
  v
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f￾￿]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
const column = (i: number) => String.fromCharCode(65 + i)

function sheetXml({ rows, chart }: Sheet) {
  const widths = rows[0].map((_, c) => Math.min(60, Math.max(10, ...rows.map((r) => String(r[c] ?? '').length + 2))))
  const body = rows.map((row, r) => {
    const bold = r === 0 || row[0] === 'Total'
    const cells = row.map((value, c) => {
      const ref = `${column(c)}${r + 1}`
      // Styles: 0 text, 1 bold text, 2 number, 3 bold number.
      return typeof value === 'number' && Number.isFinite(value)
        ? `<c r="${ref}" s="${bold ? 3 : 2}"><v>${value}</v></c>`
        : `<c r="${ref}" s="${bold ? 1 : 0}" t="inlineStr"><is><t xml:space="preserve">${esc(String(value))}</t></is></c>`
    })
    return `<row r="${r + 1}">${cells.join('')}</row>`
  })
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
  return `${XML}<worksheet xmlns="${MAIN}" xmlns:r="${DOC}"><cols>${cols.join('')}</cols><sheetData>${body.join('')}</sheetData>${chart ? '<drawing r:id="rId1"/>' : ''}</worksheet>`
}

const font = '<a:latin typeface="Gilroy"/><a:cs typeface="Gilroy"/>'
const labels = `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1000">${font}</a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>`

/** Clustered columns: column A holds the categories, each further column is a series. */
function chartXml({ name, rows }: Sheet, { title, rows: count, colors }: Chart) {
  const data = rows.slice(1, 1 + count)
  const points = (values: Cell[]) => `<c:ptCount val="${values.length}"/>${values.map((v, i) => `<c:pt idx="${i}"><c:v>${esc(String(v))}</c:v></c:pt>`).join('')}`
  const series = colors.map((color, i) => {
    const c = column(i + 1)
    return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>${name}!$${c}$1</c:f><c:strCache>${points([rows[0][i + 1]])}</c:strCache></c:strRef></c:tx>
<c:spPr><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr><c:invertIfNegative val="0"/>
<c:cat><c:strRef><c:f>${name}!$A$2:$A$${count + 1}</c:f><c:strCache>${points(data.map((r) => r[0]))}</c:strCache></c:strRef></c:cat>
<c:val><c:numRef><c:f>${name}!$${c}$2:$${c}$${count + 1}</c:f><c:numCache><c:formatCode>${FORMAT}</c:formatCode>${points(data.map((r) => r[i + 1]))}</c:numCache></c:numRef></c:val></c:ser>`
  })
  const axis = (id: number, cross: number, position: string) => `<c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${position}"/>${position === 'l' ? `<c:majorGridlines/><c:numFmt formatCode="${FORMAT}" sourceLinked="0"/>` : ''}<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="${position === 'b' ? 'low' : 'nextTo'}"/>${labels}<c:crossAx val="${cross}"/><c:crosses val="autoZero"/>`
  return `${XML}<c:chartSpace xmlns:c="${DRAW}/chart" xmlns:a="${DRAW}/main" xmlns:r="${DOC}"><c:lang val="en-US"/><c:roundedCorners val="0"/><c:chart>
<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1400" b="1">${font}</a:defRPr></a:pPr><a:r><a:rPr lang="en-US" sz="1400" b="1">${font}</a:rPr><a:t>${esc(title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>
<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>${series.join('')}<c:gapWidth val="120"/><c:overlap val="-20"/><c:axId val="1"/><c:axId val="2"/></c:barChart>
<c:catAx>${axis(1, 2, 'b')}<c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx><c:valAx>${axis(2, 1, 'l')}<c:crossBetween val="between"/></c:valAx></c:plotArea>
<c:legend><c:legendPos val="t"/><c:overlay val="0"/>${labels}</c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>${labels}</c:chartSpace>`
}

const anchor = (col: number, row: number) => `<xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff>`
const DRAWING = `${XML}<xdr:wsDr xmlns:xdr="${DRAW}/spreadsheetDrawing" xmlns:a="${DRAW}/main"><xdr:twoCellAnchor><xdr:from>${anchor(0, 17)}</xdr:from><xdr:to>${anchor(8, 40)}</xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Chart"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${DRAW}/chart"><c:chart xmlns:c="${DRAW}/chart" xmlns:r="${DOC}" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`

const STYLES = `${XML}<styleSheet xmlns="${MAIN}"><numFmts count="1"><numFmt numFmtId="164" formatCode="${FORMAT}"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Gilroy"/></font><font><b/><sz val="11"/><name val="Gilroy"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf fontId="0" applyFont="1"/><xf fontId="1" applyFont="1"/><xf fontId="0" applyFont="1" numFmtId="164" applyNumberFormat="1"/><xf fontId="1" applyFont="1" numFmtId="164" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

const relations = (items: [type: string, target: string][]) =>
  `${XML}<Relationships xmlns="${PACKAGE}/relationships">${items.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${DOC}/${type}" Target="${target}"/>`).join('')}</Relationships>`

/** Only the first sheet may carry a chart. */
export function workbook(sheets: Sheet[]): Uint8Array<ArrayBuffer> {
  const { chart } = sheets[0]
  const type = (part: string, kind: string) => `<Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.${kind}+xml"/>`
  const files: Record<string, string> = {
    '[Content_Types].xml': `${XML}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${type('/xl/workbook.xml', 'spreadsheetml.sheet.main')}${type('/xl/styles.xml', 'spreadsheetml.styles')}${sheets.map((_, i) => type(`/xl/worksheets/sheet${i + 1}.xml`, 'spreadsheetml.worksheet')).join('')}${chart ? type('/xl/drawings/drawing1.xml', 'drawing') + type('/xl/charts/chart1.xml', 'drawingml.chart') : ''}</Types>`,
    '_rels/.rels': relations([['officeDocument', 'xl/workbook.xml']]),
    'xl/workbook.xml': `${XML}<workbook xmlns="${MAIN}" xmlns:r="${DOC}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relations([...sheets.map((_, i): [string, string] => ['worksheet', `worksheets/sheet${i + 1}.xml`]), ['styles', 'styles.xml']]),
    'xl/styles.xml': STYLES,
  }
  sheets.forEach((sheet, i) => (files[`xl/worksheets/sheet${i + 1}.xml`] = sheetXml(sheet)))
  if (chart) {
    files['xl/worksheets/_rels/sheet1.xml.rels'] = relations([['drawing', '../drawings/drawing1.xml']])
    files['xl/drawings/drawing1.xml'] = DRAWING
    files['xl/drawings/_rels/drawing1.xml.rels'] = relations([['chart', '../charts/chart1.xml']])
    files['xl/charts/chart1.xml'] = chartXml(sheets[0], chart)
  }
  return zipSync(Object.fromEntries(Object.entries(files).map(([path, xml]) => [path, strToU8(xml)])))
}

export function downloadXlsx(filename: string, sheets: Sheet[]) {
  const url = URL.createObjectURL(new Blob([workbook(sheets)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** 20260908_140532 */
export function stamp(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}
