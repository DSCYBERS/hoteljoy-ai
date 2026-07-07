import { Document, Page, Text, View, StyleSheet, Image, pdf } from "@react-pdf/renderer";
import QRCode from "qrcode";

const s = StyleSheet.create({
  page: { padding: 32, fontSize: 10, fontFamily: "Helvetica", color: "#111" },
  h1: { fontSize: 18, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  h2: { fontSize: 12, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  small: { fontSize: 9, color: "#555" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  box: { border: "1pt solid #ddd", padding: 8, borderRadius: 4, marginTop: 8 },
  th: { fontFamily: "Helvetica-Bold", backgroundColor: "#f4f4f4", padding: 6, borderBottom: "1pt solid #ccc", flexDirection: "row" },
  tr: { flexDirection: "row", padding: 6, borderBottom: "1pt solid #eee" },
  cRight: { textAlign: "right" },
  right: { textAlign: "right", fontFamily: "Helvetica-Bold" },
  totals: { marginTop: 12, alignSelf: "flex-end", width: 260 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  grand: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, paddingTop: 6, borderTop: "1pt solid #333", fontFamily: "Helvetica-Bold", fontSize: 12 },
});

function inr(n: number) { return "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

const w = { desc: "40%", hsn: "12%", qty: "8%", price: "12%", rate: "8%", tax: "10%", total: "10%" };

export async function renderInvoicePdf(invoice: any, lines: any[], settings: any): Promise<Blob> {
  const qr = invoice.qr_payload ? await QRCode.toDataURL(invoice.qr_payload, { margin: 0, width: 140 }) : null;

  const doc = (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.row}>
          <View>
            <Text style={s.h1}>{settings?.legal_name || "Hotel"}</Text>
            <Text style={s.small}>{settings?.address}</Text>
            <Text style={s.small}>{[settings?.city, settings?.state, settings?.pincode].filter(Boolean).join(", ")}</Text>
            {settings?.gstin ? <Text style={s.small}>GSTIN: {settings.gstin}</Text> : null}
            {settings?.phone ? <Text style={s.small}>Phone: {settings.phone}</Text> : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.h2}>TAX INVOICE</Text>
            <Text>{invoice.invoice_number}</Text>
            <Text style={s.small}>Date: {new Date(invoice.issued_at).toLocaleDateString("en-IN")}</Text>
            <Text style={s.small}>FY: {invoice.financial_year}</Text>
            <Text style={s.small}>Status: {String(invoice.status).toUpperCase()}</Text>
          </View>
        </View>

        <View style={[s.box, { flexDirection: "row", gap: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.h2}>Bill To</Text>
            <Text>{invoice.bill_to_name}</Text>
            {invoice.bill_to_gstin ? <Text style={s.small}>GSTIN: {invoice.bill_to_gstin}</Text> : null}
            {invoice.bill_to_address ? <Text style={s.small}>{invoice.bill_to_address}</Text> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.h2}>Supply</Text>
            <Text style={s.small}>Place of supply: {invoice.place_of_supply} ({invoice.place_of_supply_code})</Text>
            <Text style={s.small}>{invoice.is_interstate ? "Inter-state (IGST)" : "Intra-state (CGST+SGST)"}</Text>
            <Text style={s.small}>SAC: {settings?.sac_code}</Text>
          </View>
        </View>

        <View style={{ marginTop: 12 }}>
          <View style={s.th}>
            <Text style={{ width: w.desc }}>Description</Text>
            <Text style={{ width: w.hsn }}>HSN/SAC</Text>
            <Text style={{ width: w.qty, textAlign: "right" }}>Qty</Text>
            <Text style={{ width: w.price, textAlign: "right" }}>Price</Text>
            <Text style={{ width: w.rate, textAlign: "right" }}>GST%</Text>
            <Text style={{ width: w.tax, textAlign: "right" }}>Tax</Text>
            <Text style={{ width: w.total, textAlign: "right" }}>Total</Text>
          </View>
          {lines.map((l) => (
            <View key={l.id} style={s.tr}>
              <Text style={{ width: w.desc }}>{l.description}</Text>
              <Text style={{ width: w.hsn }}>{l.hsn_sac}</Text>
              <Text style={{ width: w.qty, textAlign: "right" }}>{Number(l.quantity)}</Text>
              <Text style={{ width: w.price, textAlign: "right" }}>{inr(l.unit_price)}</Text>
              <Text style={{ width: w.rate, textAlign: "right" }}>{Number(l.rate)}%</Text>
              <Text style={{ width: w.tax, textAlign: "right" }}>{inr(Number(l.cgst) + Number(l.sgst) + Number(l.igst))}</Text>
              <Text style={{ width: w.total, textAlign: "right" }}>{inr(l.total)}</Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: "row", marginTop: 16, justifyContent: "space-between" }}>
          <View style={{ width: 200 }}>
            {qr ? (
              <>
                <Text style={s.h2}>Pay via UPI</Text>
                <Image src={qr} style={{ width: 120, height: 120 }} />
                <Text style={s.small}>{settings?.upi_id}</Text>
              </>
            ) : null}
          </View>
          <View style={s.totals}>
            <View style={s.totalsRow}><Text>Taxable</Text><Text>{inr(invoice.taxable_amount)}</Text></View>
            {Number(invoice.cgst) > 0 ? <View style={s.totalsRow}><Text>CGST</Text><Text>{inr(invoice.cgst)}</Text></View> : null}
            {Number(invoice.sgst) > 0 ? <View style={s.totalsRow}><Text>SGST</Text><Text>{inr(invoice.sgst)}</Text></View> : null}
            {Number(invoice.igst) > 0 ? <View style={s.totalsRow}><Text>IGST</Text><Text>{inr(invoice.igst)}</Text></View> : null}
            {Number(invoice.service_charge) > 0 ? <View style={s.totalsRow}><Text>Service Charge</Text><Text>{inr(invoice.service_charge)}</Text></View> : null}
            {Number(invoice.discount) > 0 ? <View style={s.totalsRow}><Text>Discount</Text><Text>-{inr(invoice.discount)}</Text></View> : null}
            <View style={s.grand}><Text>Total (INR)</Text><Text>{inr(invoice.total)}</Text></View>
          </View>
        </View>

        {settings?.terms ? (
          <View style={{ marginTop: 20 }}>
            <Text style={s.h2}>Terms</Text>
            <Text style={s.small}>{settings.terms}</Text>
          </View>
        ) : null}
        {invoice.notes ? (
          <View style={{ marginTop: 8 }}>
            <Text style={s.h2}>Notes</Text>
            <Text style={s.small}>{invoice.notes}</Text>
          </View>
        ) : null}
      </Page>
    </Document>
  );

  return await pdf(doc).toBlob();
}
