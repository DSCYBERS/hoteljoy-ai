import { Document, Page, Text, View, StyleSheet, pdf } from "@react-pdf/renderer";

const s = StyleSheet.create({
  page: { padding: 28, fontSize: 9, fontFamily: "Helvetica", color: "#111" },
  h1: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  h2: { fontSize: 11, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  small: { fontSize: 8, color: "#555" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  th: { fontFamily: "Helvetica-Bold", backgroundColor: "#f4f4f4", padding: 5, borderBottom: "1pt solid #ccc", flexDirection: "row" },
  tr: { flexDirection: "row", padding: 5, borderBottom: "1pt solid #eee" },
  summary: { border: "1pt solid #ddd", padding: 10, borderRadius: 4, marginVertical: 10, flexDirection: "row", gap: 12 },
  card: { flex: 1 },
});

const w = { num: "13%", date: "10%", party: "20%", gstin: "12%", pos: "10%", taxable: "9%", cgst: "6%", sgst: "6%", igst: "6%", total: "8%" };

function inr(n: any) { return "₹" + Number(n ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

export async function renderGstReportPdf(report: any, range: { from: string; to: string }, settings: any): Promise<Blob> {
  const doc = (
    <Document>
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={s.row}>
          <View>
            <Text style={s.h1}>{settings?.legal_name || "Hotel"} — GST Sales Report</Text>
            <Text style={s.small}>GSTIN: {settings?.gstin ?? "—"} · Period {range.from} → {range.to}</Text>
          </View>
          <Text style={s.small}>Generated {new Date().toLocaleString("en-IN")}</Text>
        </View>

        <View style={s.summary}>
          {(["totals", "b2b_totals", "b2c_totals"] as const).map((k, idx) => (
            <View key={k} style={s.card}>
              <Text style={s.h2}>{["Overall", "B2B (with GSTIN)", "B2C"][idx]}</Text>
              <Text>Taxable: {inr(report[k]?.taxable)}</Text>
              <Text>CGST: {inr(report[k]?.cgst)} · SGST: {inr(report[k]?.sgst)}</Text>
              <Text>IGST: {inr(report[k]?.igst)}</Text>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Total: {inr(report[k]?.total)}</Text>
            </View>
          ))}
        </View>

        <View style={s.th}>
          <Text style={{ width: w.num }}>Invoice</Text>
          <Text style={{ width: w.date }}>Date</Text>
          <Text style={{ width: w.party }}>Party</Text>
          <Text style={{ width: w.gstin }}>GSTIN</Text>
          <Text style={{ width: w.pos }}>POS</Text>
          <Text style={{ width: w.taxable, textAlign: "right" }}>Taxable</Text>
          <Text style={{ width: w.cgst, textAlign: "right" }}>CGST</Text>
          <Text style={{ width: w.sgst, textAlign: "right" }}>SGST</Text>
          <Text style={{ width: w.igst, textAlign: "right" }}>IGST</Text>
          <Text style={{ width: w.total, textAlign: "right" }}>Total</Text>
        </View>
        {(report.rows ?? []).map((r: any) => (
          <View key={r.invoice_number} style={s.tr}>
            <Text style={{ width: w.num }}>{r.invoice_number}</Text>
            <Text style={{ width: w.date }}>{new Date(r.issued_at).toLocaleDateString("en-IN")}</Text>
            <Text style={{ width: w.party }}>{r.bill_to_name}</Text>
            <Text style={{ width: w.gstin }}>{r.bill_to_gstin ?? "—"}</Text>
            <Text style={{ width: w.pos }}>{r.place_of_supply_code} {r.is_interstate ? "(I)" : ""}</Text>
            <Text style={{ width: w.taxable, textAlign: "right" }}>{inr(r.taxable_amount)}</Text>
            <Text style={{ width: w.cgst, textAlign: "right" }}>{inr(r.cgst)}</Text>
            <Text style={{ width: w.sgst, textAlign: "right" }}>{inr(r.sgst)}</Text>
            <Text style={{ width: w.igst, textAlign: "right" }}>{inr(r.igst)}</Text>
            <Text style={{ width: w.total, textAlign: "right" }}>{inr(r.total)}</Text>
          </View>
        ))}
      </Page>
    </Document>
  );
  return await pdf(doc).toBlob();
}
