import { Document, Page, Text, View, StyleSheet, pdf } from "@react-pdf/renderer";

const s = StyleSheet.create({
  page: { padding: 32, fontSize: 10, fontFamily: "Helvetica", color: "#111" },
  h1: { fontSize: 18, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  h2: { fontSize: 12, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  small: { fontSize: 9, color: "#555" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  box: { border: "1pt solid #ddd", padding: 8, borderRadius: 4, marginTop: 8 },
  th: { fontFamily: "Helvetica-Bold", backgroundColor: "#f4f4f4", padding: 6, borderBottom: "1pt solid #ccc", flexDirection: "row" },
  tr: { flexDirection: "row", padding: 6, borderBottom: "1pt solid #eee" },
  totals: { marginTop: 12, alignSelf: "flex-end", width: 240 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  grand: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, paddingTop: 6, borderTop: "1pt solid #333", fontFamily: "Helvetica-Bold", fontSize: 12 },
});

const w = { num: "18%", date: "12%", po: "14%", cc: "14%", taxable: "14%", tax: "14%", total: "14%" };

function inr(n: any) { return "₹" + Number(n ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

export async function renderStatementPdf(statement: any, invoices: any[], settings: any): Promise<Blob> {
  const company = statement.companies ?? {};
  const doc = (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.row}>
          <View>
            <Text style={s.h1}>{settings?.legal_name || "Hotel"}</Text>
            <Text style={s.small}>{settings?.address}</Text>
            {settings?.gstin ? <Text style={s.small}>GSTIN: {settings.gstin}</Text> : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.h2}>STATEMENT OF ACCOUNT</Text>
            <Text style={s.small}>Period: {statement.period_start} → {statement.period_end}</Text>
            <Text style={s.small}>Generated: {new Date(statement.created_at).toLocaleDateString("en-IN")}</Text>
          </View>
        </View>

        <View style={[s.box, { flexDirection: "row", gap: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.h2}>Bill To</Text>
            <Text>{company.name}</Text>
            {company.gstin ? <Text style={s.small}>GSTIN: {company.gstin}</Text> : null}
            {company.billing_address || company.address ? <Text style={s.small}>{company.billing_address || company.address}</Text> : null}
            {company.contact_name ? <Text style={s.small}>Attn: {company.contact_name}</Text> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.h2}>Terms</Text>
            <Text style={s.small}>Payment terms: Net {company.payment_terms_days ?? 30} days</Text>
            <Text style={s.small}>Credit limit: {inr(company.credit_limit)}</Text>
            <Text style={s.small}>Invoices in period: {statement.invoice_count}</Text>
          </View>
        </View>

        <View style={{ marginTop: 12 }}>
          <View style={s.th}>
            <Text style={{ width: w.num }}>Invoice #</Text>
            <Text style={{ width: w.date }}>Date</Text>
            <Text style={{ width: w.po }}>PO</Text>
            <Text style={{ width: w.cc }}>Cost Center</Text>
            <Text style={{ width: w.taxable, textAlign: "right" }}>Taxable</Text>
            <Text style={{ width: w.tax, textAlign: "right" }}>Tax</Text>
            <Text style={{ width: w.total, textAlign: "right" }}>Total</Text>
          </View>
          {invoices.map((i) => (
            <View key={i.id} style={s.tr}>
              <Text style={{ width: w.num }}>{i.invoice_number}</Text>
              <Text style={{ width: w.date }}>{new Date(i.issued_at).toLocaleDateString("en-IN")}</Text>
              <Text style={{ width: w.po }}>{i.po_number || "—"}</Text>
              <Text style={{ width: w.cc }}>{i.cost_center || i.department || "—"}</Text>
              <Text style={{ width: w.taxable, textAlign: "right" }}>{inr(i.taxable_amount)}</Text>
              <Text style={{ width: w.tax, textAlign: "right" }}>{inr(Number(i.cgst) + Number(i.sgst) + Number(i.igst))}</Text>
              <Text style={{ width: w.total, textAlign: "right" }}>{inr(i.total)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totals}>
          <View style={s.totalsRow}><Text>Taxable</Text><Text>{inr(statement.taxable_amount)}</Text></View>
          <View style={s.totalsRow}><Text>Tax</Text><Text>{inr(statement.tax_amount)}</Text></View>
          <View style={s.grand}><Text>Total</Text><Text>{inr(statement.total)}</Text></View>
          <View style={[s.totalsRow, { marginTop: 6 }]}><Text>Outstanding</Text><Text>{inr(statement.outstanding)}</Text></View>
        </View>

        <View style={{ marginTop: 20 }}>
          <Text style={s.small}>This statement summarizes invoices for the period. Please remit outstanding balance per agreed payment terms.</Text>
        </View>
      </Page>
    </Document>
  );
  return await pdf(doc).toBlob();
}
